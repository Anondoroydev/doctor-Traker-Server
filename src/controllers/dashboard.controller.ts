// Builds dashboard totals and date-based patient and doctor analytics from MongoDB.
import type { Request, Response } from "express";
import { z } from "zod";
import { Doctor } from "../models/Doctor.js";
import { Patient } from "../models/Patient.js";
import { parseQuery } from "../utils/parseQuery.js";

const dashboardQuerySchema = z.object({
  days: z.coerce.number().int().min(7).max(365).default(30),
});

export async function getDashboard(request: Request, response: Response): Promise<void> {
  const { days } = parseQuery(dashboardQuerySchema, request.query);
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - days + 1);
  since.setUTCHours(0, 0, 0, 0);

  const [totalDoctors, totalPatients, patientsPerDoctor, patientsByDate] = await Promise.all([
    Doctor.countDocuments(),
    Patient.countDocuments(),
    Doctor.aggregate([
      // Count related patients in MongoDB without loading their documents into the API.
      {
        $lookup: {
          from: Patient.collection.name,
          let: { doctorId: "$_id" },
          pipeline: [
            { $match: { $expr: { $eq: ["$doctorId", "$$doctorId"] } } },
            { $count: "count" },
          ],
          as: "patientStats",
        },
      },
      {
        $project: {
          _id: 0,
          doctorId: "$_id",
          doctorName: "$name",
          patientCount: { $ifNull: [{ $arrayElemAt: ["$patientStats.count", 0] }, 0] },
        },
      },
      { $sort: { patientCount: -1, doctorName: 1 } },
      { $limit: 10 },
    ]),
    Patient.aggregate([
      { $match: { createdAt: { $gte: since } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  response.json({
    data: {
      totalDoctors,
      totalPatients,
      patientsPerDoctor,
      patientsByDate: patientsByDate.map(({ _id, count }) => ({ date: _id, count })),
      dateRangeDays: days,
    },
  });
}
