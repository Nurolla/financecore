package com.financecore.account.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.http.ResponseEntity;
import java.util.Map;
import java.util.HashMap;

@RestController
@RequestMapping("/api/v1/accounts")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3002"})
public class AccountController {

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        Map<String, Object> response = new HashMap<>();
        response.put("status", "healthy");
        response.put("service", "account-service");
        response.put("version", "1.0.0");
        response.put("timestamp", System.currentTimeMillis());
        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<?> getAccounts() {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Account service is running");
        response.put("data", new Object[0]);
        return ResponseEntity.ok(response);
    }

    @PostMapping
    public ResponseEntity<?> createAccount(@RequestBody Map<String, Object> accountData) {
        Map<String, Object> response = new HashMap<>();
        response.put("message", "Account created successfully");
        response.put("id", "acc_" + System.currentTimeMillis());
        return ResponseEntity.status(201).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getAccount(@PathVariable String id) {
        Map<String, Object> response = new HashMap<>();
        response.put("id", id);
        response.put("balance", 1000.00);
        response.put("status", "ACTIVE");
        return ResponseEntity.ok(response);
    }
}