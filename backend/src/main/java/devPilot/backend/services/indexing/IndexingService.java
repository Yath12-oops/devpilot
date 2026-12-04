package devPilot.backend.services.indexing;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import devPilot.backend.entity.IndexStatus;
import devPilot.backend.entity.Repository;
import devPilot.backend.exceptions.BadRequestException;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.RepositoryRepository;
import devPilot.backend.services.UserService;
import devPilot.backend.services.ai.RagSettings;
import devPilot.backend.services.github.GithubApiClient;
import devPilot.backend.services.github.GithubRateLimiter;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Service
@RequiredArgsConstructor
@Slf4j
public class IndexingService {

    private static final int VECTOR_BATCH_SIZE = 32;
    private static final int PROGRESS_EVERY_N_FILES = 5;

    private final RepositoryRepository repositoryRepository;
    private final UserService userService;
    private final GithubApiClient githubApiClient;
    private final CodeFileFilter fileFilter;
    private final CodeChunker codeChunker;
    private final GithubRateLimiter rateLimiter;
    private final VectorStore vectorStore;

    @Value("${app.indexing.max-file-bytes:102400}")
    private long maxFileBytes;

    public Repository startIndexing(UUID repoId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repoId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));

        if (repo.getIndexStatus() == IndexStatus.INDEXING) {
            throw new BadRequestException("Repository is already being indexed");
        }

        repo.setIndexStatus(IndexStatus.INDEXING);
        repo.setFilesProcessed(0);
        repo.setFilesTotal(0);
        repo.setChunkCount(0);
        repo.setErrorMessage(null);
        repo.setUpdatedAt(Instant.now());
        return repositoryRepository.save(repo);
    }

    @Async("indexingExecutor")
    public void indexAsync(UUID repoId, UUID userId) {
        try {
            doIndex(repoId, userId);
        } catch (Exception ex) {
            log.error("Indexing failed for repo {}", repoId, ex);
            markFailed(repoId, ex.getMessage());
        }
    }

    private void doIndex(UUID repoId, UUID userId) {
        Repository repo = repositoryRepository.findByIdAndUserId(repoId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));

        String repoKey = repoId.toString();
        String accessToken = userService.decryptAccessToken(userService.requiredById(userId));

        deleteExistingVectors(repoKey);

        Map<String, Object> tree = githubApiClient.getRepoTree(
                accessToken, repo.getOwner(), repo.getName(), repo.getDefaultBranch());

        List<String> files = listIndexableFiles(tree);

        repo.setFilesTotal(files.size());
        repo.setFilesProcessed(0);
        repo.setChunkCount(0);
        repo.setIndexStatus(IndexStatus.INDEXING);
        repo.setErrorMessage(null);
        saveProgress(repo);

        List<Document> batch = new ArrayList<>(VECTOR_BATCH_SIZE);
        int processed = 0;
        int totalChunks = 0;

        for (String path : files) {
            try {
                String content = githubApiClient.getFileContent(
                        accessToken, repo.getOwner(), repo.getName(), path);
                rateLimiter.pause();

                if (content != null) {
                    List<Document> chunks = codeChunker.chunkFile(repoKey, path, content);
                    totalChunks += chunks.size();
                    batch.addAll(chunks);

                    if (batch.size() >= VECTOR_BATCH_SIZE) {
                        vectorStore.add(new ArrayList<>(batch));
                        batch.clear();
                    }
                }
            } catch (Exception ex) {
                log.warn("Skipping file {} for repo {}: {}", path, repoId, ex.getMessage());
            }

            processed++;

            if (processed % PROGRESS_EVERY_N_FILES == 0 || processed == files.size()) {
                repo.setFilesProcessed(processed);
                repo.setChunkCount(totalChunks);
                repo.setIndexStatus(IndexStatus.INDEXING);
                saveProgress(repo);
            }
        }

        if (!batch.isEmpty()) {
            vectorStore.add(new ArrayList<>(batch));
        }

        repo.setFilesProcessed(processed);
        repo.setChunkCount(totalChunks);
        markReady(repo);
    }

    @SuppressWarnings("unchecked")
    private List<String> listIndexableFiles(Map<String, Object> tree) {
        if (tree == null || tree.get("tree") == null) {
            return List.of();
        }

        List<Map<String, Object>> entries = (List<Map<String, Object>>) tree.get("tree");

        return entries.stream()
                .filter(entry -> "blob".equals(String.valueOf(entry.get("type"))))
                .filter(entry -> {
                    String path = String.valueOf(entry.get("path"));
                    long size = entry.get("size") instanceof Number n ? n.longValue() : 0L;
                    return fileFilter.isEligible(path, size, maxFileBytes);
                })
                .map(entry -> String.valueOf(entry.get("path")))
                .toList();
    }

    private void deleteExistingVectors(String repoId) {
        try {
            var filter = new FilterExpressionBuilder().eq(RagSettings.METADATA_REPO_ID, repoId).build();
            vectorStore.delete(filter);
        } catch (Exception ex) {
            log.warn("Could not delete existing vectors for repo {}: {}", repoId, ex.getMessage());
        }
    }

    private void saveProgress(Repository repo) {
        repo.setUpdatedAt(Instant.now());
        repositoryRepository.save(repo);
    }

    private void markReady(Repository repo) {
        repo.setIndexStatus(IndexStatus.READY);
        repo.setIndexedAt(Instant.now());
        repo.setErrorMessage(null);
        repo.setUpdatedAt(Instant.now());
        repositoryRepository.save(repo);
        log.info("Indexed {} files ({} chunks) for {}", repo.getFilesProcessed(), repo.getChunkCount(), repo.getFullName());
    }

    private void markFailed(UUID repoId, String message) {
        repositoryRepository.findById(repoId).ifPresent(repo -> {
            repo.setIndexStatus(IndexStatus.FAILED);
            repo.setErrorMessage(message != null && message.length() > 2000 ? message.substring(0, 2000) : message);
            repo.setUpdatedAt(Instant.now());
            repositoryRepository.save(repo);
        });
    }
}
