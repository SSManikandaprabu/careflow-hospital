import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../utils/prisma.js';

export const dispensePharmacySchema = z.object({
  tokenNumber: z.string().min(1),
  patientName: z.string().min(1),
  doctorName: z.string().min(1),
  items: z.array(
    z.object({
      name: z.string(),
      quantity: z.number().int().positive(),
      frequency: z.string(),
      priceINR: z.number().nonnegative(),
    })
  ).min(1),
  totalAmount: z.number().nonnegative(),
});

export const createLabOrderSchema = z.object({
  patientName: z.string().min(1).default('Guest Outpatient'),
  bookingDate: z.string().min(1),
  tests: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      category: z.string(),
      priceINR: z.number().nonnegative(),
    })
  ).min(1),
  totalAmount: z.number().nonnegative(),
});

export const createEmergencyDispatchSchema = z.object({
  callerName: z.string().min(1),
  phone: z.string().min(5),
  location: z.string().min(3),
  emergencyType: z.string().min(2),
  severity: z.string().optional(),
});

export const getPharmacyOrders = async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.pharmacyOrder.findMany({
      orderBy: { dispensedAt: 'desc' },
      take: 25,
    });
    res.json({ success: true, data: orders });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const dispensePharmacyOrder = async (req: Request, res: Response) => {
  try {
    const parsed = dispensePharmacySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid pharmacy order payload' });
    }

    const { tokenNumber, patientName, doctorName, items, totalAmount } = parsed.data;
    const order = await prisma.pharmacyOrder.upsert({
      where: { tokenNumber },
      update: {
        patientName,
        doctorName,
        itemsJson: JSON.stringify(items),
        totalAmount,
        status: 'DISPENSED',
        dispensedAt: new Date(),
      },
      create: {
        tokenNumber,
        patientName,
        doctorName,
        itemsJson: JSON.stringify(items),
        totalAmount,
        status: 'DISPENSED',
      },
    });

    res.status(201).json({ success: true, data: order });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getLabOrders = async (_req: Request, res: Response) => {
  try {
    const orders = await prisma.labOrder.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    res.json({ success: true, data: orders });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createLabOrder = async (req: Request, res: Response) => {
  try {
    const parsed = createLabOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid lab order payload' });
    }

    const { patientName, bookingDate, tests, totalAmount } = parsed.data;
    const orderNumber = `LAB-${Date.now().toString().slice(-6)}`;
    const order = await prisma.labOrder.create({
      data: {
        orderNumber,
        patientName,
        bookingDate,
        testsJson: JSON.stringify(tests),
        totalAmount,
        status: 'SCHEDULED',
      },
    });

    res.status(201).json({ success: true, data: order });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getEmergencyDispatches = async (_req: Request, res: Response) => {
  try {
    const dispatches = await prisma.emergencyDispatch.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
    });
    res.json({ success: true, data: dispatches });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createEmergencyDispatch = async (req: Request, res: Response) => {
  try {
    const parsed = createEmergencyDispatchSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid SOS dispatch payload' });
    }

    const { callerName, phone, location, emergencyType, severity } = parsed.data;
    const units = ['ALS-Unit-01 (Cardiac/Trauma)', 'ALS-Unit-04 (Stroke/Neuro)', 'BLS-Unit-07 (Rapid Response)'];
    const assignedUnit = units[Math.floor(Math.random() * units.length)];
    const dispatchCode = `SOS-${Date.now().toString().slice(-5)}`;

    const dispatch = await prisma.emergencyDispatch.create({
      data: {
        dispatchCode,
        callerName,
        phone,
        location,
        emergencyType,
        severity: severity || 'CRITICAL',
        assignedUnit,
        etaMinutes: 6,
        status: 'DISPATCHED',
      },
    });

    res.status(201).json({ success: true, data: dispatch });
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
};
