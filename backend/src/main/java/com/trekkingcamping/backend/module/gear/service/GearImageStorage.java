package com.trekkingcamping.backend.module.gear.service;

import com.trekkingcamping.backend.module.tour.service.TourImageStorage;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@Component
public class GearImageStorage {
    private final TourImageStorage delegate;

    public GearImageStorage(@Value("${GEAR_UPLOAD_DIR:uploads/gears}") String directory) {
        this.delegate = new TourImageStorage(directory, "/api/media/gears/");
    }

    public String save(MultipartFile file) throws IOException {
        return delegate.save(file);
    }

    public Resource read(String name) {
        return delegate.read(name);
    }
}
