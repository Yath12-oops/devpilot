package devPilot.backend.services.ai;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.SearchRequest;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.stereotype.Service;

import devPilot.backend.dto.CitationDto;
import lombok.RequiredArgsConstructor;

@Service 
@RequiredArgsConstructor 
public class CodeContextRetriever {
    
    private static final String NO_MATCHES = "(no matching code chunks found)";
    
    private final VectorStore vectorStore;
    private final CitationMapper citationMapper;

    public RetrievedContext retrieve(UUID repositoryId, String question) {
        if (repositoryId == null || question == null || question.isBlank()) {
            return new RetrievedContext(List.of(), NO_MATCHES);
        }

        var filterExpression = new FilterExpressionBuilder()
                .eq(RagSettings.METADATA_REPO_ID, repositoryId.toString())
                .build();

        SearchRequest searchRequest = SearchRequest.builder()
                .query(question)
                .topK(RagSettings.TOP_K_CHUNKS)
                .filterExpression(filterExpression)
                .build();

        List<Document> documents = vectorStore.similaritySearch(searchRequest);
        if (documents == null || documents.isEmpty()) {
            return new RetrievedContext(List.of(), NO_MATCHES);
        }

        List<CitationDto> citations = documents.stream()
                .map(citationMapper::fromDocument)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        String contextText = documents.stream()
                .map(Document::getText)
                .collect(Collectors.joining("\n\n---\n\n"));

        return new RetrievedContext(citations, contextText);
    }
}
