package devPilot.backend.services.indexing;

import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Component;

@Component
public class CodeFileFilter {
    
    private static final Set<String> SKIP_DIR_PARTS= Set.of(
        "node_modules",
        ".git",
        "build",
        "dist",
        "target",
        ".next",
        "vendor",
        "__pycache__",
        ".idea",
        ".vscode",
        ".coverage",
        "out"
    );

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
        ".java", ".kt", ".kts", ".scala",
        ".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs",
        ".py", ".go", ".rb", ".php", ".rs",
        ".c", ".cpp", ".h", ".hpp", ".cs",
        ".swift", ".m", ".mm",
        ".md", ".mdx", ".txt",
        ".yml", ".yaml", ".json", ".toml", ".xml",
        ".properties", ".gradle", ".sql",
        ".sh", ".bash", ".zsh",
        "dockerfile", "makefile",
        ".html", ".css", ".scss", ".sass",
        ".vue", ".svelte"
    );

    private static final Set<String> SKIP_FILENAMES = Set.of(
        "package-lock.json",
        "yarn.lock",
        "pnpm-lock.yaml",
        "composer.lock",
        "cargo.lock",
        "poetry.lock"
    );

    public boolean isEligible(String path, long sizeBytes, long maxFileBytes) {
        if (path == null || path.isBlank()) {
            return false;
        }

        if (sizeBytes < 0 || sizeBytes > maxFileBytes) {
            return false;
        }

        String[] parts = path.replace('\\', '/').split("/", -1);
        String fileName = parts[parts.length - 1];
        if (fileName.isEmpty()) {
            return false;
        }

        String lowerFileName = fileName.toLowerCase(Locale.ROOT);
        if (SKIP_FILENAMES.contains(lowerFileName)) {
            return false;
        }

        for (int i = 0; i < parts.length - 1; i++) {
            if (SKIP_DIR_PARTS.contains(parts[i].toLowerCase(Locale.ROOT))) {
                return false;
            }
        }

        int dotIndex = lowerFileName.lastIndexOf('.');
        if (dotIndex <= 0) {
            return ALLOWED_EXTENSIONS.contains(lowerFileName);
        }

        return ALLOWED_EXTENSIONS.contains(lowerFileName.substring(dotIndex));
    }

    public String detectLanguage(String path){
        String lower= path.toLowerCase(Locale.ROOT);
        String fileName=lower.substring(lower.lastIndexOf('/')+1);

        if("dockerfile".equals(fileName)){
            return "dockerfile";
        }

        if("makefile".equals(fileName)){
            return "makefile";
        }

        int dot=fileName.lastIndexOf('.');
        if(dot<0){
            return "text";
        }

        return fileName.substring(dot+1);
        
    }
}
