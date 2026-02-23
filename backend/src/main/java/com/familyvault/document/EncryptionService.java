package com.familyvault.document;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

@Service
public class EncryptionService {

    private static final String ALGORITHM = "AES/GCM/NoPadding";
    private static final int GCM_TAG_LENGTH = 128;
    private static final int IV_LENGTH = 12;
    private static final int KEY_SIZE = 256;

    private final SecretKey masterKey;

    public EncryptionService(@Value("${app.encryption.master-key}") String masterKeyStr) {
        byte[] keyBytes = masterKeyStr.getBytes();
        // Ensure key is exactly 32 bytes for AES-256
        byte[] key = new byte[32];
        System.arraycopy(keyBytes, 0, key, 0, Math.min(keyBytes.length, 32));
        this.masterKey = new SecretKeySpec(key, "AES");
    }

    /**
     * Generates a new per-document encryption key
     */
    public String generateDocumentKey() throws Exception {
        KeyGenerator keyGen = KeyGenerator.getInstance("AES");
        keyGen.init(KEY_SIZE);
        SecretKey key = keyGen.generateKey();
        return Base64.getEncoder().encodeToString(key.getEncoded());
    }

    /**
     * Encrypts data with the given key
     * Returns Base64(IV + ciphertext)
     */
    public byte[] encrypt(byte[] data, String encodedKey) throws Exception {
        SecretKey key = decodeKey(encodedKey);

        byte[] iv = new byte[IV_LENGTH];
        new SecureRandom().nextBytes(iv);

        Cipher cipher = Cipher.getInstance(ALGORITHM);
        GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
        cipher.init(Cipher.ENCRYPT_MODE, key, spec);

        byte[] cipherText = cipher.doFinal(data);

        // Prepend IV to ciphertext
        byte[] result = new byte[iv.length + cipherText.length];
        System.arraycopy(iv, 0, result, 0, iv.length);
        System.arraycopy(cipherText, 0, result, iv.length, cipherText.length);

        return result;
    }

    /**
     * Decrypts data with the given key
     * Expects Base64(IV + ciphertext)
     */
    public byte[] decrypt(byte[] encryptedData, String encodedKey) throws Exception {
        SecretKey key = decodeKey(encodedKey);

        byte[] iv = new byte[IV_LENGTH];
        System.arraycopy(encryptedData, 0, iv, 0, IV_LENGTH);

        byte[] cipherText = new byte[encryptedData.length - IV_LENGTH];
        System.arraycopy(encryptedData, IV_LENGTH, cipherText, 0, cipherText.length);

        Cipher cipher = Cipher.getInstance(ALGORITHM);
        GCMParameterSpec spec = new GCMParameterSpec(GCM_TAG_LENGTH, iv);
        cipher.init(Cipher.DECRYPT_MODE, key, spec);

        return cipher.doFinal(cipherText);
    }

    /**
     * Encrypts the document key with the master key for secure storage
     */
    public String encryptDocumentKey(String documentKey) throws Exception {
        byte[] encrypted = encrypt(documentKey.getBytes(),
                Base64.getEncoder().encodeToString(masterKey.getEncoded()));
        return Base64.getEncoder().encodeToString(encrypted);
    }

    /**
     * Decrypts the document key using the master key
     */
    public String decryptDocumentKey(String encryptedDocumentKey) throws Exception {
        byte[] encrypted = Base64.getDecoder().decode(encryptedDocumentKey);
        byte[] decrypted = decrypt(encrypted,
                Base64.getEncoder().encodeToString(masterKey.getEncoded()));
        return new String(decrypted);
    }

    private SecretKey decodeKey(String encodedKey) {
        byte[] keyBytes = Base64.getDecoder().decode(encodedKey);
        return new SecretKeySpec(keyBytes, "AES");
    }
}
