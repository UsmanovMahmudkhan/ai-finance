package com.finance.backend.service;

import com.finance.backend.model.Receipt;
import org.springframework.web.multipart.MultipartFile;
import java.util.List;

public interface ReceiptService {
    Receipt uploadReceipt(Long userId, MultipartFile file);

    List<Receipt> getUserReceipts(Long userId);

    Receipt getReceipt(Long id);
}
