package com.finance.backend.service;

import com.finance.backend.model.Receipt;
import com.finance.backend.model.User;
import com.finance.backend.dto.AIAnalysisResponse;
import com.finance.backend.repository.ReceiptRepository;
import com.finance.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.UUID;

@Service
public class ReceiptServiceImpl implements ReceiptService {

    @Autowired
    private ReceiptRepository receiptRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PythonAIServiceClient aiServiceClient;

    @Autowired
    private GoalService goalService;

    private final Path rootLocation = Paths.get("uploads");

    @Override
    public Receipt uploadReceipt(Long userId, MultipartFile file) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));

        try {
            if (!Files.exists(rootLocation)) {
                Files.createDirectories(rootLocation);
            }

            String filename = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
            Files.copy(file.getInputStream(), rootLocation.resolve(filename));

            Receipt receipt = new Receipt();
            receipt.setUser(user);
            receipt.setImageUrl(rootLocation.resolve(filename).toString());
            receipt.setStatus(com.finance.backend.model.ReceiptStatus.PROCESSING);

            // Call Python AI Service
            try {
                AIAnalysisResponse analysis = aiServiceClient.analyzeReceipt(rootLocation.resolve(filename));

                if (analysis != null && "success".equals(analysis.getStatus())) {
                    receipt.setStatus(com.finance.backend.model.ReceiptStatus.COMPLETED);

                    // Create Transaction
                    com.finance.backend.model.Transaction transaction = new com.finance.backend.model.Transaction();
                    transaction.setReceipt(receipt);
                    if (analysis.getData() != null) {
                        transaction.setMerchantName(analysis.getData().getMerchant_name());
                        try {
                            if (analysis.getData().getDate() != null) {
                                transaction.setTransactionDate(java.time.LocalDate.parse(analysis.getData().getDate()));
                            }
                        } catch (Exception e) {
                            System.err.println("Date parse error: " + e.getMessage());
                        }
                        transaction.setTotalAmount(analysis.getData().getTotal_amount());
                        transaction.setCurrency(analysis.getData().getCurrency());

                        // Create Items
                        if (analysis.getData().getItems() != null) {
                            List<com.finance.backend.model.Item> items = new java.util.ArrayList<>();
                            for (AIAnalysisResponse.ExtractedItem extractedItem : analysis.getData().getItems()) {
                                com.finance.backend.model.Item item = new com.finance.backend.model.Item();
                                item.setTransaction(transaction);
                                item.setDescription(extractedItem.getDescription());
                                item.setQuantity(extractedItem.getQuantity());
                                item.setUnitPrice(extractedItem.getUnit_price());
                                item.setCategory(extractedItem.getCategory());
                                items.add(item);
                            }
                            transaction.setItems(items);
                        }
                    }
                    receipt.setTransaction(transaction);

                    System.out.println("AI Analysis Result: " + analysis);
                } else {
                    receipt.setStatus(com.finance.backend.model.ReceiptStatus.FAILED);
                }
            } catch (Exception e) {
                System.err.println("AI Service failed: " + e.getMessage());
                receipt.setStatus(com.finance.backend.model.ReceiptStatus.FAILED);
            }

            Receipt savedReceipt = receiptRepository.save(receipt);

            // Update goal progress after successful receipt processing
            if (receipt.getStatus() == com.finance.backend.model.ReceiptStatus.COMPLETED) {
                try {
                    goalService.updateGoalProgress(userId);
                } catch (Exception e) {
                    System.err.println("Failed to update goal progress: " + e.getMessage());
                }
            }

            return savedReceipt;
        } catch (IOException e) {
            throw new RuntimeException("Failed to store file", e);
        }
    }

    @Override
    public List<Receipt> getUserReceipts(Long userId) {
        return receiptRepository.findByUser_Id(userId);
    }

    @Override
    public Receipt getReceipt(Long id) {
        return receiptRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Receipt not found"));
    }
}
