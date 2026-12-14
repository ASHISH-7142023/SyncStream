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

@RestController
@RequestMapping("/api/files")
@CrossOrigin(origins = "*")
/**
 * REST API for file uploads and media handling.
 */
public class FileController {

    private final FileService fileService;

    public FileController(FileService fileService) {
        this.fileService = fileService;
    }

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        try {
            String fileId = fileService.storeFile(file);
            return ResponseEntity.ok(java.util.Map.of(
                    "fileId", fileId,
                    "fileName", file.getOriginalFilename(),
                    "fileSize", file.getSize(),
                    "fileType", file.getContentType()
            ));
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
            try {
                if (resource.getContentType() != null && !resource.getContentType().isBlank()) {
                    mediaType = MediaType.parseMediaType(resource.getContentType());
                }
            } catch (Exception ignored) {
                mediaType = MediaType.APPLICATION_OCTET_STREAM;
            }

            return ResponseEntity.ok()
                    .contentType(mediaType)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                    .body(new InputStreamResource(resource.getInputStream()));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}

