// Defines patient records, their required doctor reference, and query-supporting indexes.
import mongoose, { Schema } from "mongoose";

const patientSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    age: { type: Number, min: 0, max: 120 },
    phone: { type: String, trim: true, maxlength: 30 },
    email: { type: String, trim: true, lowercase: true },
    condition: { type: String, required: true, trim: true, maxlength: 120 },
    doctorId: {
      type: Schema.Types.ObjectId,
      ref: "Doctor",
      required: true,
    },
  },
  { timestamps: true },
);

patientSchema.index({ name: "text", condition: "text" });
patientSchema.index({ condition: 1, createdAt: -1 });
patientSchema.index({ doctorId: 1, createdAt: -1 });
patientSchema.index({ createdAt: -1 });

export const Patient = mongoose.model("Patient", patientSchema);
