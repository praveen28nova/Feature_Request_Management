package com.example.featurerequest.service;

import org.springframework.stereotype.Service;

import java.time.Year;
import java.util.UUID;

@Service
public class RequestNumberService {

    public String next() {
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "FR-" + Year.now().getValue() + "-" + suffix;
    }
}
