import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../modules/auth/user.model';
import { Supplier } from '../modules/suppliers/supplier.model';
import { InventoryItem } from '../modules/inventory/inventory.model';
import { Order } from '../modules/orders/order.model';
import { Shipment } from '../modules/shipments/shipment.model';
import { StockMovement } from '../modules/inventory/stock-movement.model';

dotenv.config();

export const seedDummyData = async (exitOnComplete = false) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/stockhub');
    }
    console.log('Connected to MongoDB. Clearing warehouse data (preserving users)...');

    await Supplier.deleteMany({});
    await InventoryItem.deleteMany({});
    await Order.deleteMany({});
    await Shipment.deleteMany({});
    await StockMovement.deleteMany({});

    console.log('Warehouse data cleared. Seeding new data...');

    // Preserve existing admin user or create default admin if none exists
    let admin = await User.findOne({ email: 'admin@stockhub.com' }) || await User.findOne({ role: 'admin' });
    if (!admin) {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash('admin12345', salt);
      admin = await User.create({
        name: 'Mayank Nagora',
        email: 'admin@stockhub.com',
        passwordHash,
        role: 'admin',
      });
      console.log('Default admin user created (admin@stockhub.com / admin123)');
    } else {
      console.log(`Preserving existing admin user: ${admin.name} (${admin.email})`);
    }

    // 2. Suppliers (10)
    const supplierDocs = [];
    const realSuppliers = [
      "TechTronics Solutions", "Global Office Supplies", "ErgoFurniture Co.",
      "Apex Hardware", "NextGen Electronics", "BlueSky Logistics",
      "Quantum Devices", "Summit Office Needs", "Pioneer Components", "Horizon Tech"
    ];
    for (let i = 0; i < 10; i++) {
      const sName = realSuppliers[i]!;
      supplierDocs.push({
        name: sName,
        contactPerson: `Contact Person ${i + 1}`,
        email: `contact@${sName.toLowerCase().replace(/\s+/g, '')}.com`,
        phone: `+1 555-010${i}`,
        address: `${i + 1}00 Business Blvd, City`
      });
    }
    const suppliers = await Supplier.insertMany(supplierDocs);
    console.log('10 Suppliers created');

    // 3. Inventory Items (100)
    const inventoryDocs = [];
    const realProducts: Array<{ name: string; category: string }> = [
      // Beauty
      { name: "Vitamin C Face Serum", category: "Beauty" },
      { name: "Hydrating Hyaluronic Moisturizer", category: "Beauty" },
      { name: "Matte Lipstick Set", category: "Beauty" },
      { name: "Argan Oil Hair Mask", category: "Beauty" },
      { name: "Sunscreen SPF 50 Lotion", category: "Beauty" },
      { name: "Charcoal Facial Cleanser", category: "Beauty" },
      { name: "Rosewater Toning Mist", category: "Beauty" },
      { name: "Keratin Repair Shampoo", category: "Beauty" },
      { name: "Niacinamide Pore Serum", category: "Beauty" },
      { name: "Aloe Vera Soothing Gel", category: "Beauty" },
      // Electronics
      { name: "MacBook Pro 16-inch", category: "Electronics" },
      { name: "Dell XPS 15", category: "Electronics" },
      { name: "ThinkPad T14", category: "Electronics" },
      { name: "iPad Pro 12.9", category: "Electronics" },
      { name: "Samsung Galaxy S23", category: "Electronics" },
      { name: "LG 27 inch 4K Monitor", category: "Electronics" },
      { name: "Apple Watch Series 9", category: "Electronics" },
      { name: "Kindle Paperwhite", category: "Electronics" },
      { name: "GoPro HERO11", category: "Electronics" },
      { name: "DJI Mini 3 Pro", category: "Electronics" },
      // Audio
      { name: "Sony WH-1000XM5", category: "Audio" },
      { name: "AirPods Pro", category: "Audio" },
      { name: "Bose QuietComfort 45", category: "Audio" },
      { name: "Studio Condenser Microphone", category: "Audio" },
      { name: "Bluetooth Bookshelf Speakers", category: "Audio" },
      { name: "Wireless Lavalier Mic", category: "Audio" },
      // Gaming
      { name: "Nintendo Switch", category: "Gaming" },
      { name: "PlayStation 5", category: "Gaming" },
      { name: "Xbox Series X", category: "Gaming" },
      { name: "Samsung Odyssey G7", category: "Gaming" },
      { name: "Razer DeathAdder Mouse", category: "Gaming" },
      { name: "RGB Gaming Headset", category: "Gaming" },
      // Components
      { name: "Nvidia RTX 4090", category: "Components" },
      { name: "Corsair Vengeance RAM 32GB", category: "Components" },
      { name: "Intel Core i9 Processor", category: "Components" },
      { name: "AMD Ryzen 9 Processor", category: "Components" },
      { name: "EVGA Power Supply 850W", category: "Components" },
      { name: "NZXT PC Case", category: "Components" },
      { name: "Noctua CPU Cooler", category: "Components" },
      { name: "Samsung T7 SSD 1TB", category: "Components" },
      // Accessories
      { name: "Logitech MX Master 3", category: "Accessories" },
      { name: "USB-C Multiport Hub", category: "Accessories" },
      { name: "HDMI Cable 6ft", category: "Accessories" },
      { name: "Wireless Fast Charger", category: "Accessories" },
      { name: "Aluminum Laptop Stand", category: "Accessories" },
      { name: "Mechanical Keyboard", category: "Accessories" },
      { name: "Webcam 1080p", category: "Accessories" },
      { name: "Anker PowerBank 20000mAh", category: "Accessories" },
      { name: "SanDisk Extreme MicroSD", category: "Accessories" },
      { name: "Ethernet Cable 50ft", category: "Accessories" },
      // Furniture
      { name: "Ergonomic Office Chair", category: "Furniture" },
      { name: "Standing Desk Pro", category: "Furniture" },
      { name: "Wooden Bookshelf", category: "Furniture" },
      { name: "Steel Filing Cabinet", category: "Furniture" },
      { name: "Conference Table", category: "Furniture" },
      { name: "Modern Leather Sofa", category: "Furniture" },
      { name: "Minimalist Coffee Table", category: "Furniture" },
      { name: "Ergonomic Footrest", category: "Furniture" },
      // Office Supplies
      { name: "A4 Paper Ream", category: "Office Supplies" },
      { name: "Gel Pens 12-pack", category: "Office Supplies" },
      { name: "Sticky Notes Pack", category: "Office Supplies" },
      { name: "Heavy Duty Stapler", category: "Office Supplies" },
      { name: "Spiral Notebooks 5-pack", category: "Office Supplies" },
      { name: "Magnetic Whiteboard", category: "Office Supplies" },
      { name: "Whiteboard Markers Set", category: "Office Supplies" },
      { name: "Desk Organizer Tray", category: "Office Supplies" },
      // Hardware
      { name: "Cordless Power Drill", category: "Hardware" },
      { name: "Precision Screwdriver Set", category: "Hardware" },
      { name: "Claw Hammer", category: "Hardware" },
      { name: "Steel Tape Measure", category: "Hardware" },
      { name: "Combination Wrench Set", category: "Hardware" },
      { name: "Insulated Pliers Set", category: "Hardware" },
      { name: "Safety Glasses", category: "Hardware" },
      { name: "Heavy Duty Work Gloves", category: "Hardware" },
      // Apparel
      { name: "Cotton Crewneck T-Shirt", category: "Apparel" },
      { name: "Slim Fit Denim Jeans", category: "Apparel" },
      { name: "Waterproof Windbreaker Jacket", category: "Apparel" },
      { name: "Running Sneakers", category: "Apparel" },
      { name: "Wool Knit Beanie", category: "Apparel" },
      { name: "Canvas Tote Bag", category: "Apparel" },
      // Home & Kitchen
      { name: "Stainless Steel Electric Kettle", category: "Home & Kitchen" },
      { name: "Non-Stick Frying Pan", category: "Home & Kitchen" },
      { name: "Ceramic Dinnerware Set", category: "Home & Kitchen" },
      { name: "Air Purifier HEPA Filter", category: "Home & Kitchen" },
      { name: "LED Desk Lamp", category: "Home & Kitchen" },
      { name: "Insulated Vacuum Flask", category: "Home & Kitchen" },
      // Health & Wellness
      { name: "Multivitamin Daily Gummies", category: "Health & Wellness" },
      { name: "Whey Protein Isolate 1kg", category: "Health & Wellness" },
      { name: "Digital Blood Pressure Monitor", category: "Health & Wellness" },
      { name: "Essential Oil Diffuser", category: "Health & Wellness" },
      { name: "First Aid Emergency Kit", category: "Health & Wellness" },
      // Sports & Outdoors
      { name: "Non-Slip Yoga Mat", category: "Sports & Outdoors" },
      { name: "Adjustable Dumbbell Set", category: "Sports & Outdoors" },
      { name: "Camping Sleeping Bag", category: "Sports & Outdoors" },
      { name: "Insulated Hydration Bottle", category: "Sports & Outdoors" },
      { name: "Resistance Bands 5-Pack", category: "Sports & Outdoors" },
      // Food & Beverages
      { name: "Artisan Arabica Coffee Beans", category: "Food & Beverages" },
      { name: "Organic Green Tea Tin", category: "Food & Beverages" },
      // Books & Stationery
      { name: "Hardcover Dotted Journal", category: "Books & Stationery" },
      // Automotive
      { name: "Portable Tire Inflator", category: "Automotive" }
    ];
    let healthyIdx = 0;
    for (let i = 0; i < 100; i++) {
      let qty: number;
      if (i % 20 === 0) {
        qty = 0; // 5 out-of-stock items
      } else if (i % 20 === 1) {
        qty = 1; // 5 low-stock items
      } else if (i % 10 === 2) {
        qty = 2; // 10 low-stock items
      } else {
        // 80 healthy items summing to 475 (total across all 100 items = 500)
        if (healthyIdx < 20) qty = 4;
        else if (healthyIdx < 40) qty = 5;
        else if (healthyIdx < 60) qty = 6;
        else if (healthyIdx < 75) qty = 8;
        else qty = 11;
        healthyIdx++;
      }

      const product = realProducts[i] || { name: `Extra Product ${i}`, category: 'General' };
      inventoryDocs.push({
        name: product.name,
        SKU: `PRD-${1000 + i}`,
        category: product.category,
        quantity: qty,
        reservedQuantity: 0,
        reorderThreshold: 3,
        unitCost: Math.floor(Math.random() * 500) + 10,
        supplierId: suppliers[i % 10]!._id
      });
    }
    const items = await InventoryItem.insertMany(inventoryDocs);
    console.log('100 Inventory items created (500 total stock, with low-stock and out-of-stock items)');

    // Stock movements for items
    const movements = items.map(item => ({
      inventoryItemId: item._id,
      itemName: item.name,
      itemSKU: item.SKU,
      type: 'IN',
      quantity: item.quantity + item.reservedQuantity,
      previousQuantity: 0,
      newQuantity: item.quantity + item.reservedQuantity,
      referenceType: 'Manual',
      note: 'Initial stock load',
      createdBy: admin._id
    }));
    await StockMovement.insertMany(movements);

    // 4. Orders (100)
    const orderDocs = [];
    const statuses = ['Processing', 'Processing', 'Delivered', 'Cancelled'] as const;
    const realCustomers = [
      "Acme Corp", "Stark Industries", "Wayne Enterprises", "Daily Planet",
      "Oscorp", "Cyberdyne Systems", "Umbrella Corp", "InGen", "Massive Dynamic",
      "Globex Corporation", "Soylent Corp", "Gringotts", "Tyrell Corporation"
    ];
    // Distribute 35 orders across the last 30 days with variable daily counts (1 to 6) for a dynamic trend chart,
    // and the remaining 65 orders across the rest of the past 12 months.
    const recentDaySchedule = [
      0, 0, 0,
      2, 2, 2, 2, 2,
      5, 5,
      8, 8, 8, 8, 8, 8,
      11,
      14, 14, 14, 14,
      17, 17,
      20, 20, 20, 20, 20,
      23, 23, 23,
      26,
      28, 28, 28
    ]; // 35 orders across 11 days in the last 30 days

    for (let i = 1; i <= 100; i++) {
      const orderItems = [];
      const numItems = Math.floor(Math.random() * 3) + 1; // 1 to 3 items per order
      let totalAmount = 0;

      for (let j = 0; j < numItems; j++) {
        const item = items[Math.floor(Math.random() * items.length)]!;
        const qty = Math.floor(Math.random() * 5) + 1;
        orderItems.push({
          inventoryItemId: item._id as any,
          name: item.name,
          quantity: qty,
          unitPrice: item.unitCost
        });
        totalAmount += (qty * item.unitCost);
      }

      const date = new Date();
      const daysAgo = i <= recentDaySchedule.length
        ? recentDaySchedule[i - 1]!
        : 31 + Math.floor(((i - recentDaySchedule.length - 1) * 333) / (100 - recentDaySchedule.length));
      date.setDate(date.getDate() - daysAgo);
      date.setHours((i * 3) % 24, (i * 11) % 60, 0, 0);

      const areaCodes = ['212', '312', '415', '555', '617', '702', '800', '917', '305', '206'];
      const area = areaCodes[Math.floor(Math.random() * areaCodes.length)];
      const randomPhone = `+1 (${area}) ${Math.floor(100 + Math.random() * 900)}-${Math.floor(1000 + Math.random() * 9000)}`;

      const custName = realCustomers[i % realCustomers.length]!;
      const cleanCustName = custName.toLowerCase().replace(/[^a-z0-9]/g, '');
      const custEmail = `orders@${cleanCustName}.com`;

      orderDocs.push({
        orderNumber: `ORD-${2000 + i}`,
        customerName: custName,
        customerEmail: custEmail,
        phoneNumber: randomPhone,
        phone: randomPhone,
        items: orderItems,
        status: statuses[i % statuses.length],
        totalAmount,
        createdBy: admin._id,
        createdAt: date,
        updatedAt: date
      });
    }
    const orders = await Order.insertMany(orderDocs);
    console.log('100 Orders created');

    // 5. Shipments (100)
    const shipmentDocs = [];
    const carriers = ['FedEx', 'UPS', 'DHL', 'USPS'];

    for (let i = 0; i < 100; i++) {
      const order = orders[i]!;
      const date = new Date(order.createdAt);
      date.setDate(date.getDate() + 1); // Dispatch 1 day after order

      let status: 'Preparing' | 'In Transit' | 'Delivered' | 'Cancelled';
      if (order.status === 'Delivered') {
        status = 'Delivered';
      } else if (order.status === 'Cancelled') {
        status = 'Cancelled';
      } else {
        status = i % 2 === 0 ? 'Preparing' : 'In Transit';
      }

      shipmentDocs.push({
        shipmentNumber: `SHP-${9000 + i}`,
        orderId: order._id as any,
        carrier: carriers[i % carriers.length],
        trackingNumber: `TRK${1000000 + i}`,
        status: status,
        dispatchDate: date,
        estimatedDeliveryDate: new Date(date.getTime() + 4 * 24 * 60 * 60 * 1000),
        deliveredAt: status === 'Delivered' ? new Date(date.getTime() + 3 * 24 * 60 * 60 * 1000) : undefined
      });
    }
    await Shipment.insertMany(shipmentDocs);
    console.log('100 Shipments created');

    console.log('🎉 Huge amount of dummy data seeded successfully!');
    if (exitOnComplete) {
      process.exit(0);
    }
  } catch (error) {
    console.error('Error seeding dummy data:', error);
    if (exitOnComplete) {
      process.exit(1);
    }
    throw error;
  }
};

const CATEGORY_SEED_CATALOG: Record<string, Array<{ name: string; SKU: string; unitCost: number; quantity: number }>> = {
  Beauty: [
    { name: 'Vitamin C Face Serum', SKU: 'BTY-1001', unitCost: 499, quantity: 25 },
    { name: 'Hydrating Hyaluronic Moisturizer', SKU: 'BTY-1002', unitCost: 649, quantity: 18 },
    { name: 'Matte Lipstick Set', SKU: 'BTY-1003', unitCost: 799, quantity: 22 },
    { name: 'Argan Oil Hair Mask', SKU: 'BTY-1004', unitCost: 549, quantity: 15 },
    { name: 'Sunscreen SPF 50 Lotion', SKU: 'BTY-1005', unitCost: 399, quantity: 30 },
  ],
  Electronics: [
    { name: 'Smartwatch AMOLED Pro', SKU: 'ELC-1001', unitCost: 3499, quantity: 12 },
    { name: '27-inch 4K IPS Monitor', SKU: 'ELC-1002', unitCost: 22999, quantity: 8 },
    { name: 'Portable SSD 1TB', SKU: 'ELC-1003', unitCost: 6999, quantity: 16 },
    { name: 'USB-C GaN Charger 65W', SKU: 'ELC-1004', unitCost: 1899, quantity: 24 },
    { name: 'Smart WiFi Security Camera', SKU: 'ELC-1005', unitCost: 2499, quantity: 14 },
  ],
  Accessories: [
    { name: 'Braided USB-C Cable 2m', SKU: 'ACC-1001', unitCost: 399, quantity: 40 },
    { name: 'Aluminum Laptop Stand', SKU: 'ACC-1002', unitCost: 1299, quantity: 20 },
    { name: 'Wireless Charging Pad', SKU: 'ACC-1003', unitCost: 999, quantity: 25 },
    { name: 'Anti-Theft Laptop Backpack', SKU: 'ACC-1004', unitCost: 1999, quantity: 15 },
    { name: 'Neoprene Sleeve 15-inch', SKU: 'ACC-1005', unitCost: 699, quantity: 30 },
  ],
  Components: [
    { name: 'NVMe M.2 SSD 1TB', SKU: 'CMP-1001', unitCost: 5499, quantity: 14 },
    { name: 'DDR5 RAM 16GB Kit', SKU: 'CMP-1002', unitCost: 4899, quantity: 12 },
    { name: 'Modular Power Supply 750W', SKU: 'CMP-1003', unitCost: 6499, quantity: 9 },
    { name: 'PWM Cooling Fan 120mm', SKU: 'CMP-1004', unitCost: 799, quantity: 35 },
    { name: 'Thermal Paste Pro 4g', SKU: 'CMP-1005', unitCost: 499, quantity: 45 },
  ],
  Audio: [
    { name: 'ANC Wireless Headphones', SKU: 'AUD-1001', unitCost: 4999, quantity: 15 },
    { name: 'TWS Bluetooth Earbuds', SKU: 'AUD-1002', unitCost: 1999, quantity: 28 },
    { name: 'Studio Condenser Mic', SKU: 'AUD-1003', unitCost: 3499, quantity: 10 },
    { name: 'Portable Bluetooth Speaker', SKU: 'AUD-1004', unitCost: 2299, quantity: 20 },
    { name: 'USB Audio Interface', SKU: 'AUD-1005', unitCost: 6999, quantity: 7 },
  ],
  Furniture: [
    { name: 'Ergonomic Mesh Office Chair', SKU: 'FRN-1001', unitCost: 8999, quantity: 10 },
    { name: 'Height Adjustable Desk', SKU: 'FRN-1002', unitCost: 14999, quantity: 6 },
    { name: '3-Tier Metal Bookshelf', SKU: 'FRN-1003', unitCost: 3999, quantity: 12 },
    { name: 'Lockable Steel Cabinet', SKU: 'FRN-1004', unitCost: 7499, quantity: 8 },
    { name: 'Ergonomic Under-Desk Footrest', SKU: 'FRN-1005', unitCost: 1499, quantity: 18 },
  ],
  'Office Supplies': [
    { name: 'A4 Copier Paper 500 Sheets', SKU: 'OFF-1001', unitCost: 349, quantity: 60 },
    { name: 'Gel Ink Pens Box of 12', SKU: 'OFF-1002', unitCost: 199, quantity: 50 },
    { name: 'Sticky Notes Assorted Pack', SKU: 'OFF-1003', unitCost: 149, quantity: 75 },
    { name: 'Heavy Duty Desktop Stapler', SKU: 'OFF-1004', unitCost: 299, quantity: 30 },
    { name: 'Magnetic Dry-Erase Board', SKU: 'OFF-1005', unitCost: 1299, quantity: 14 },
  ],
  Hardware: [
    { name: 'Cordless Drill Driver 20V', SKU: 'HDW-1001', unitCost: 3999, quantity: 12 },
    { name: 'Precision Screwdriver Kit', SKU: 'HDW-1002', unitCost: 699, quantity: 28 },
    { name: 'Steel Claw Hammer', SKU: 'HDW-1003', unitCost: 449, quantity: 24 },
    { name: 'Measuring Tape 5m', SKU: 'HDW-1004', unitCost: 249, quantity: 40 },
    { name: 'Combination Wrench Set', SKU: 'HDW-1005', unitCost: 1199, quantity: 16 },
  ],
  Gaming: [
    { name: 'Mechanical RGB Gaming Keyboard', SKU: 'GMG-1001', unitCost: 3299, quantity: 18 },
    { name: 'Lightweight Wireless Gaming Mouse', SKU: 'GMG-1002', unitCost: 2499, quantity: 22 },
    { name: 'Surround Sound Gaming Headset', SKU: 'GMG-1003', unitCost: 2799, quantity: 16 },
    { name: 'XL Extended Mouse Pad', SKU: 'GMG-1004', unitCost: 599, quantity: 35 },
    { name: 'Dual-Sense Wireless Controller', SKU: 'GMG-1005', unitCost: 4999, quantity: 11 },
  ],
  Apparel: [
    { name: 'Cotton Crewneck T-Shirt', SKU: 'APL-1001', unitCost: 499, quantity: 40 },
    { name: 'Slim Fit Denim Jeans', SKU: 'APL-1002', unitCost: 1499, quantity: 25 },
    { name: 'Waterproof Windbreaker Jacket', SKU: 'APL-1003', unitCost: 2199, quantity: 15 },
    { name: 'Breathable Running Sneakers', SKU: 'APL-1004', unitCost: 2499, quantity: 18 },
    { name: 'Canvas Everyday Tote Bag', SKU: 'APL-1005', unitCost: 699, quantity: 30 },
  ],
  'Home & Kitchen': [
    { name: 'Stainless Steel Electric Kettle', SKU: 'HMK-1001', unitCost: 1199, quantity: 20 },
    { name: 'Non-Stick Frying Pan 26cm', SKU: 'HMK-1002', unitCost: 899, quantity: 24 },
    { name: 'Ceramic Dinnerware 12-Piece Set', SKU: 'HMK-1003', unitCost: 2499, quantity: 10 },
    { name: 'HEPA Air Purifier', SKU: 'HMK-1004', unitCost: 6999, quantity: 8 },
    { name: 'Insulated Vacuum Flask 1L', SKU: 'HMK-1005', unitCost: 799, quantity: 32 },
  ],
  'Health & Wellness': [
    { name: 'Multivitamin Daily Gummies', SKU: 'HLW-1001', unitCost: 599, quantity: 35 },
    { name: 'Whey Protein Isolate 1kg', SKU: 'HLW-1002', unitCost: 2499, quantity: 16 },
    { name: 'Digital Blood Pressure Monitor', SKU: 'HLW-1003', unitCost: 1899, quantity: 14 },
    { name: 'Ultrasonic Essential Oil Diffuser', SKU: 'HLW-1004', unitCost: 1299, quantity: 18 },
    { name: 'Compact First Aid Kit', SKU: 'HLW-1005', unitCost: 499, quantity: 28 },
  ],
  'Sports & Outdoors': [
    { name: 'Non-Slip TPE Yoga Mat', SKU: 'SPO-1001', unitCost: 899, quantity: 25 },
    { name: 'Adjustable Dumbbell Pair', SKU: 'SPO-1002', unitCost: 3499, quantity: 10 },
    { name: 'All-Season Camping Sleeping Bag', SKU: 'SPO-1003', unitCost: 1999, quantity: 12 },
    { name: 'Resistance Bands 5-Pack', SKU: 'SPO-1004', unitCost: 549, quantity: 36 },
    { name: 'Insulated Sports Water Bottle', SKU: 'SPO-1005', unitCost: 499, quantity: 40 },
  ],
  'Food & Beverages': [
    { name: 'Artisan Arabica Coffee Beans 500g', SKU: 'FNB-1001', unitCost: 649, quantity: 30 },
    { name: 'Organic Darjeeling Green Tea Tin', SKU: 'FNB-1002', unitCost: 399, quantity: 35 },
    { name: 'Raw Himalayan Multiflora Honey 500g', SKU: 'FNB-1003', unitCost: 499, quantity: 25 },
    { name: 'Roasted Almond & Trail Mix 400g', SKU: 'FNB-1004', unitCost: 449, quantity: 28 },
    { name: 'Cold-Pressed Extra Virgin Olive Oil 1L', SKU: 'FNB-1005', unitCost: 999, quantity: 18 },
  ],
  'Toys & Games': [
    { name: 'Wooden Building Blocks 100-Piece', SKU: 'TOY-1001', unitCost: 899, quantity: 20 },
    { name: 'Strategy Board Game Classic', SKU: 'TOY-1002', unitCost: 1299, quantity: 16 },
    { name: '1000-Piece Scenic Jigsaw Puzzle', SKU: 'TOY-1003', unitCost: 599, quantity: 24 },
    { name: 'Remote Control Stunt Car', SKU: 'TOY-1004', unitCost: 1499, quantity: 15 },
    { name: 'STEM Robotics Starter Kit', SKU: 'TOY-1005', unitCost: 2199, quantity: 12 },
  ],
  'Books & Stationery': [
    { name: 'Hardcover Dotted Bullet Journal', SKU: 'BKS-1001', unitCost: 399, quantity: 40 },
    { name: 'Calligraphy Fountain Pen Set', SKU: 'BKS-1002', unitCost: 799, quantity: 22 },
    { name: 'Acrylic Paint 24-Color Studio Set', SKU: 'BKS-1003', unitCost: 649, quantity: 26 },
    { name: 'A3 Heavyweight Sketchbook', SKU: 'BKS-1004', unitCost: 449, quantity: 30 },
    { name: '2026 Daily Productivity Planner', SKU: 'BKS-1005', unitCost: 549, quantity: 28 },
  ],
  Automotive: [
    { name: 'Portable Digital Tire Inflator', SKU: 'AUT-1001', unitCost: 2199, quantity: 14 },
    { name: 'Dual-USB Fast Car Charger', SKU: 'AUT-1002', unitCost: 499, quantity: 35 },
    { name: 'Microfiber Car Wash Cloth 6-Pack', SKU: 'AUT-1003', unitCost: 349, quantity: 40 },
    { name: 'Magnetic Dashboard Phone Mount', SKU: 'AUT-1004', unitCost: 599, quantity: 28 },
    { name: 'Full HD 1080p Dash Camera', SKU: 'AUT-1005', unitCost: 3499, quantity: 10 },
  ],
};

export const ensureMinimumCategoryItems = async (minPerCategory = 5): Promise<void> => {
  const defaultSupplier = await Supplier.findOne().select('_id');
  const adminUser =
    (await User.findOne({ email: 'admin@stockhub.com' }).select('_id')) ||
    (await User.findOne().select('_id'));
  const existingSkus = new Set(
    (await InventoryItem.find({}, 'SKU').lean()).map((doc: any) => doc.SKU)
  );

  for (const [category, templates] of Object.entries(CATEGORY_SEED_CATALOG)) {
    const currentCount = await InventoryItem.countDocuments({ category });
    if (currentCount >= minPerCategory) continue;

    let needed = minPerCategory - currentCount;
    const toInsert = [];

    for (const tpl of templates) {
      if (needed <= 0) break;
      if (existingSkus.has(tpl.SKU)) continue;
      existingSkus.add(tpl.SKU);
      toInsert.push({
        name: tpl.name,
        SKU: tpl.SKU,
        category,
        quantity: tpl.quantity,
        reservedQuantity: 0,
        reorderThreshold: 5,
        unitCost: tpl.unitCost,
        supplierId: defaultSupplier?._id,
      });
      needed--;
    }

    if (toInsert.length > 0) {
      const inserted = await InventoryItem.insertMany(toInsert);
      if (adminUser) {
        await StockMovement.insertMany(
          inserted.map((item) => ({
            inventoryItemId: item._id,
            itemName: item.name,
            itemSKU: item.SKU,
            type: 'IN',
            quantity: item.quantity,
            previousQuantity: 0,
            newQuantity: item.quantity,
            referenceType: 'Manual',
            note: `Auto-seeded ${category} inventory`,
            createdBy: adminUser._id,
          }))
        );
      }
      console.log(`Added ${inserted.length} items to category "${category}"`);
    }
  }
};

if (typeof process !== 'undefined' && process.argv[1]?.includes('seed-dummy')) {
  seedDummyData(true);
}

