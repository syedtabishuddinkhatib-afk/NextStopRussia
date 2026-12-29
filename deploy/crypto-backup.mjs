#!/usr/bin/env node
/**
 * Authenticated Backup Encryption Utility — AES-256-GCM + scrypt (zero dependencies)
 * Envelope format:
 *   [0..7]   Magic header: "NSRBK01\0" (8 bytes)
 *   [8..23]  Random scrypt salt (16 bytes)
 *   [24..35] Random GCM nonce/IV (12 bytes)
 *   [36..51] GCM authentication tag (16 bytes)
 *   [52..]   AES-256-GCM ciphertext
 *
 * Security guarantee:
 *   On decrypt, ALL ciphertext is authenticated with decipher.final() BEFORE
 *   any plaintext bytes are written to the output file or released for restore.
 *   Any wrong passphrase, bit flip, truncation, or tampered tag exits non-zero
 *   with NO output file created.
 *
 * Usage:
 *   node deploy/crypto-backup.mjs encrypt <inputFile> <outputFile.enc>
 *   node deploy/crypto-backup.mjs decrypt <inputFile.enc> <outputFile>
 * Requires BACKUP_PASSPHRASE env var.
 */
import crypto from "crypto";
import fs from "fs";

const MAGIC = Buffer.from("NSRBK01\0", "ascii");
const SALT_LEN = 16;
const IV_LEN = 12;
const TAG_LEN = 16;
const HEADER_LEN = MAGIC.length + SALT_LEN + IV_LEN + TAG_LEN; // 52 bytes
const SCRYPT_OPTS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

const [, , mode, inputPath, outputPath] = process.argv;
const passphrase = process.env.BACKUP_PASSPHRASE || "";

if (!["encrypt", "decrypt"].includes(mode) || !inputPath || !outputPath) {
  console.error("Usage: node deploy/crypto-backup.mjs <encrypt|decrypt> <input> <output>");
  process.exit(2);
}

if (passphrase.length < 12) {
  console.error("ERROR: BACKUP_PASSPHRASE must be at least 12 characters long.");
  process.exit(2);
}

function deriveKey(pass, salt) {
  return crypto.scryptSync(pass, salt, 32, SCRYPT_OPTS);
}

if (mode === "encrypt") {
  const plaintext = fs.readFileSync(inputPath);
  const salt = crypto.randomBytes(SALT_LEN);
  const iv = crypto.randomBytes(IV_LEN);
  const key = deriveKey(passphrase, salt);

  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.concat([MAGIC, salt, iv]));
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();

  const envelope = Buffer.concat([MAGIC, salt, iv, tag, ciphertext]);
  const tmpOut = `${outputPath}.tmp`;
  fs.writeFileSync(tmpOut, envelope, { mode: 0o600 });
  fs.renameSync(tmpOut, outputPath);
  console.log(`Encrypted ${plaintext.length} bytes -> ${outputPath} (${envelope.length} bytes, AES-256-GCM)`);
} else {
  const envelope = fs.readFileSync(inputPath);
  if (envelope.length < HEADER_LEN) {
    console.error("ERROR: Backup file is truncated or invalid.");
    process.exit(1);
  }
  const magic = envelope.subarray(0, MAGIC.length);
  if (!magic.equals(MAGIC)) {
    console.error("ERROR: Invalid backup envelope header.");
    process.exit(1);
  }
  const salt = envelope.subarray(MAGIC.length, MAGIC.length + SALT_LEN);
  const iv = envelope.subarray(MAGIC.length + SALT_LEN, MAGIC.length + SALT_LEN + IV_LEN);
  const tag = envelope.subarray(MAGIC.length + SALT_LEN + IV_LEN, HEADER_LEN);
  const ciphertext = envelope.subarray(HEADER_LEN);

  const key = deriveKey(passphrase, salt);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(Buffer.concat([MAGIC, salt, iv]));
  decipher.setAuthTag(tag);

  let plaintext;
  try {
    // Cryptographic authentication happens in final() BEFORE anything is written!
    plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  } catch {
    console.error("ERROR: Authentication failed — wrong passphrase, corrupted archive, or tampered tag. Nothing released.");
    process.exit(1);
  }

  const tmpOut = `${outputPath}.tmp`;
  fs.writeFileSync(tmpOut, plaintext, { mode: 0o600 });
  fs.renameSync(tmpOut, outputPath);
  console.log(`Authenticated & decrypted ${inputPath} -> ${outputPath} (${plaintext.length} bytes)`);
}
