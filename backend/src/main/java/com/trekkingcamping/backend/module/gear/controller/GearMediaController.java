package com.trekkingcamping.backend.module.gear.controller;

import com.trekkingcamping.backend.module.gear.service.GearImageStorage;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.concurrent.TimeUnit;

@RestController
public class GearMediaController {
    private final GearImageStorage storage;

    public GearMediaController(GearImageStorage storage) {
        this.storage = storage;
    }

    @GetMapping("/api/media/gears/{name}")
    public ResponseEntity<Resource> read(@PathVariable String name) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(30, TimeUnit.DAYS).cachePublic().immutable())
                .eTag("\"" + name + "\"")
                .body(storage.read(name));
    }
}
