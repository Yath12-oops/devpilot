package devPilot.backend.services.ai;

import java.util.List;
import java.util.Map;

import org.springframework.ai.document.Document;
import org.springframework.stereotype.Component;

import devPilot.backend.dto.CitationDto;
import lombok.RequiredArgsConstructor;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Component
@RequiredArgsConstructor
public class CitationMapper {

    private final JsonMapper jsonMapper;

    public List<CitationDto> fromJson(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }

        try {
            List<CitationDto> citations = jsonMapper.readValue(
                    json,
                    new TypeReference<List<CitationDto>>() {});
            return citations == null ? List.of() : citations;
        } catch (Exception ex) {
            return List.of();
        }
    }

    public String toJson(List<CitationDto> citations) {
        if (citations == null || citations.isEmpty()) {
            return "[]";
        }

        try {
            return jsonMapper.writeValueAsString(citations);
        } catch (Exception ex) {
            return "[]";
        }
    }

    public CitationDto fromDocument(Document document) {
        if (document == null) {
            return null;
        }

        Map<String, Object> metadata = document.getMetadata();
        if (metadata == null || metadata.isEmpty()) {
            return null;
        }

        String filePath = stringVal(metadata.get("filePath"));
        if (filePath == null) {
            return null;
        }

        Integer startLine = intVal(metadata.get("startLine"));
        Integer endLine = intVal(metadata.get("endLine"));
        if (startLine == null && endLine != null) {
            startLine = endLine;
        }
        if (endLine == null) {
            endLine = startLine;
        }

        return new CitationDto(
                filePath,
                startLine,
                endLine,
                stringVal(metadata.get("language")));
    }

    private static Integer intVal(Object value) {
        if (value == null) {
            return null;
        }

        if (value instanceof Number number) {
            return number.intValue();
        }

        try {
            return Integer.valueOf(String.valueOf(value).trim());
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private static String stringVal(Object value) {
        if (value == null) {
            return null;
        }

        String text = String.valueOf(value).trim();
        return text.isEmpty() ? null : text;
    }
}
