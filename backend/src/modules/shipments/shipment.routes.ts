import { Router } from 'express';
import { getShipments, getShipmentById, getShipmentByOrderId, createShipment, updateShipmentStatus, getNextTrackingNumber, getNextShipmentNumber } from './shipment.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.get('/next-shipment-number', protect, getNextShipmentNumber);
router.get('/next-tracking-number', protect, getNextTrackingNumber);
router.get('/by-order/:orderId', protect, getShipmentByOrderId);

router.route('/')
  .get(protect, getShipments)
  .post(protect, createShipment);

router.route('/:id')
  .get(protect, getShipmentById);

router.route('/:id/status')
  .patch(protect, updateShipmentStatus);

export default router;
