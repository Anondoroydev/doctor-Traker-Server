import assert from "node:assert/strict";
import test from "node:test";
import { registerPatientSchema } from "./auth.js";

test("patient signup does not require or accept a doctor ID", () => {
  const signup = {
    name: "Patient Example",
    email: "PATIENT@example.com",
    password: "a-strong-password",
    phone: "+15551234567",
  };

  const result = registerPatientSchema.safeParse(signup);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.email, "patient@example.com");
    assert.equal("doctorId" in result.data, false);
  }

  assert.equal(
    registerPatientSchema.safeParse({ ...signup, doctorId: "507f1f77bcf86cd799439011" })
      .success,
    false,
  );
});
