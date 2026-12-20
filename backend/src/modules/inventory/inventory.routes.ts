import { Router } from 'express';
import { getItems, getItemById, getNextSku, createItem, updateItem, deleteItem } from './inventory.controller';
import { protect } from '../../middleware/auth.middleware';

const router = Router();

router.get('/next-sku', protect, getNextSku);

router.route('/')
  .get(protect, getItems)
  .post(protect, createItem);

router.route('/:id')
  .get(protect, getItemById)
  .put(protect, updateItem)
  .delete(protect, deleteItem);

export default router;
