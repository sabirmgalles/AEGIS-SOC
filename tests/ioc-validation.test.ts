import { describe, it, expect } from "vitest";
import { detectIocType, validateIocValue } from "../lib/ioc-validation";

describe("IOC validation", () => {
  it("detects IPv4 correctly", () => {
    expect(detectIocType("185.220.101.4")).toBe("IPV4");
    expect(validateIocValue("185.220.101.4", "IPV4")).toBe(true);
    expect(validateIocValue("999.999.999.999", "IPV4")).toBe(false);
  });

  it("detects file hashes by length", () => {
    expect(detectIocType("d41d8cd98f00b204e9800998ecf8427e")).toBe("FILE_HASH_MD5");
    expect(detectIocType("da39a3ee5e6b4b0d3255bfef95601890afd80709")).toBe("FILE_HASH_SHA1");
    expect(detectIocType("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b8")).toBe(null); // 62 hex chars, not a valid hash length
  });

  it("detects domains vs URLs", () => {
    expect(detectIocType("malicious-domain.example")).toBe("DOMAIN");
    expect(detectIocType("https://malicious-domain.example/payload")).toBe("URL");
  });

  it("rejects mismatched type/value pairs", () => {
    expect(validateIocValue("not-an-ip", "IPV4")).toBe(false);
    expect(validateIocValue("185.220.101.4", "DOMAIN")).toBe(false);
  });
});
