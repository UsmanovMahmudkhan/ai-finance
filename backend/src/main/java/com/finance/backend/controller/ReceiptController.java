package com.finance.backend.controller;

import com.finance.backend.model.Receipt;
import com.finance.backend.service.ReceiptService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

@RestController
@RequestMapping("/api/receipts")
@CrossOrigin(origins = "*") // Allow all for MVP
public class ReceiptController {

    @Autowired
    private ReceiptService receiptService;

    @PostMapping("/upload")
    public ResponseEntity<Receipt> uploadReceipt(@RequestParam("userId") Long userId,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(receiptService.uploadReceipt(userId, file));
    }

    @GetMapping("/user/{userId}")
    public ResponseEntity<List<Receipt>> getUserReceipts(@PathVariable Long userId) {
        return ResponseEntity.ok(receiptService.getUserReceipts(userId));
    }

    @GetMapping("/{id}")
    public ResponseEntity<Receipt> getReceipt(@PathVariable Long id) {
        return ResponseEntity.ok(receiptService.getReceipt(id));
    }
}
