// Handles doctor directory queries, profile changes, and doctor-specific patient listings.
import type { Request, Response } from "express";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { ApiError } from "../utils/ApiError.js";
import { escapeRegex } from "../validators/common.js";
import { parseObjectId } from "../validators/objectId.js";
import {
  createDoctorSchema,
  listDoctorPatientsQuerySchema,
  listDoctorsQuerySchema,
  updateDoctorSchema,
} from "../validators/doctor.js";
import { parseQuery } from "../utils/parseQuery.js";

export async function listDoctors(request: Request, response: Response): Promise<void> {
  const query = parseQuery(listDoctorsQuerySchema, request.query);
  const filter: Record<string, unknown> = {};

  if (query.search) filter.$text = { $search: query.search };
  if (query.specialization) {
    filter.specialization = { $regex: escapeRegex(query.specialization), $options: "i" };
  }
  if (query.hospital) {
    filter.hospital = { $regex: escapeRegex(query.hospital), $options: "i" };
  }
  if (query.startDate || query.endDate) {
    filter.createdAt = {
      ...(query.startDate ? { $gte: new Date(`${query.startDate}T00:00:00.000Z`) } : {}),
      ...(query.endDate ? { $lte: new Date(`${query.endDate}T23:59:59.999Z`) } : {}),
    };
  }

  const [doctors, total] = await Promise.all([
    Doctor.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Doctor.countDocuments(filter),
  ]);

  response.json({
    data: doctors,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  });
}

export async function createDoctor(request: Request, response: Response): Promise<void> {
  const doctorData = createDoctorSchema.parse(request.body);
  const doctor = await Doctor.create(doctorData);
  response.status(201).json({ data: doctor });
}

export async function getDoctor(request: Request, response: Response): Promise<void> {
  const doctorId = parseObjectId(request.params.id);
  const doctor = await Doctor.findById(doctorId).lean();
  if (!doctor) throw new ApiError(404, "Doctor not found");
  response.json({ data: doctor });
}

export async function updateDoctor(request: Request, response: Response): Promise<void> {
  const doctorId = parseObjectId(request.params.id);
  const changes = updateDoctorSchema.parse(request.body);
  const doctor = await Doctor.findByIdAndUpdate(doctorId, changes, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!doctor) throw new ApiError(404, "Doctor not found");
  response.json({ data: doctor });
}

export async function deleteDoctor(request: Request, response: Response): Promise<void> {
  const doctorId = parseObjectId(request.params.id);
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) throw new ApiError(404, "Doctor not found");

  // Preserve the doctor-patient relationship instead of orphaning patient records.
  const patientCount = await Patient.countDocuments({ doctorId });
  if (patientCount > 0) {
    throw new ApiError(409, "Cannot delete a doctor who still has patients");
  }

  await doctor.deleteOne();
  response.status(204).end();
}

export async function listDoctorPatients(request: Request, response: Response): Promise<void> {
  const doctorId = parseObjectId(request.params.id);
  const doctorExists = await Doctor.exists({ _id: doctorId });
  if (!doctorExists) throw new ApiError(404, "Doctor not found");

  const query = parseQuery(listDoctorPatientsQuerySchema, request.query);
  const filter: Record<string, unknown> = { doctorId };
  if (query.search) filter.$text = { $search: query.search };
  if (query.startDate || query.endDate) {
    filter.createdAt = {
      ...(query.startDate ? { $gte: new Date(`${query.startDate}T00:00:00.000Z`) } : {}),
      ...(query.endDate ? { $lte: new Date(`${query.endDate}T23:59:59.999Z`) } : {}),
    };
  }

  const [patients, total] = await Promise.all([
    Patient.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit)
      .lean(),
    Patient.countDocuments(filter),
  ]);

  response.json({
    data: patients,
    pagination: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    },
  });
}
