package com.syncstream.controller;

import com.syncstream.service.FileService;
import org.springframework.core.io.InputStreamResource;
import org.springframework.data.mongodb.gridfs.GridFsResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Set;

@RestController
@RequestMapping("/api/files")
/**
 * REST API for authenticated file uploads and safe media delivery.
 */
public class FileController {

    private static final Set<String> SAFE_INLINE_TYPES = Set.of(
            "image/png",
            "image/jpeg",
            "image/jpg",
            "image/gif",
            "image/webp",
            "audio/webm",
            "audio/ogg",
            "audio/mpeg",
            "audio/mp4",
            "audio/wav",
            "video/mp4",
            "video/webm",
            "application/pdf"
    );

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            return ResponseEntity.badRequest().body(java.util.Map.of("error", "Uploaded file cannot be empty"));
        }
        try {
            String fileId = fileService.storeFile(file);
            String rawType = file.getContentType();
            return ResponseEntity.ok(java.util.Map.of(
                    "fileId", fileId,
                    "fileName", file.getOriginalFilename() != null ? file.getOriginalFilename() : "file",
                    "fileSize", file.getSize(),
                    "fileType", rawType != null ? rawType : MediaType.APPLICATION_OCTET_STREAM_VALUE
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest()
                    .body(java.util.Map.of("error", e.getMessage()));
        } catch (IOException e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(java.util.Map.of("error", "Could not store file"));
        }
    }

    @GetMapping({"/{id}", "/download/{id}"})
    public ResponseEntity<InputStreamResource> getFile(@PathVariable String id) {
        try {
            GridFsResource resource = fileService.getFile(id);
            if (resource == null) {
                return ResponseEntity.notFound().build();
            }

            MediaType mediaType = MediaType.APPLICATION_OCTET_STREAM;
            boolean safeInline = false;
            try {
                if (resource.getContentType() != null && !resource.getContentType().isBlank()) {
                    MediaType parsed = MediaType.parseMediaType(resource.getContentType());
                    String baseType = (parsed.getType() + "/" + parsed.getSubtype()).toLowerCase();
                    if (SAFE_INLINE_TYPES.contains(baseType)) {
                        mediaType = parsed;
                        safeInline = true;
                    }
                }
            } catch (Exception ignored) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            String safeFilename = sanitizeFilename(resource.getFilename());
            String disposition = (safeInline ? "inline" : "attachment") + "; filename=\"" + safeFilename + "\"";

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header("X-Content-Type-Options", "nosniff")
                    .header(HttpHeaders.CONTENT_DISPOSITION, disposition)
                    .body(new InputStreamResource(resource.getInputStream()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }

    private String sanitizeFilename(String filename) {
        if (filename == null || filename.isBlank()) {
            return "file";
        }
        return filename.replaceAll("[\\r\\n\";\\\\/]+", "_");
    }
}

