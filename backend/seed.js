require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./model/user');
const Product = require('./model/Product');

const sampleProducts = [
  {
    name: 'Everyday Backpack',
    description: 'A durable backpack with a padded laptop sleeve and roomy main compartment.',
    price: 49.99,
    category: 'Accessories',
    stock: 24,
    imageUrls: 'https://placehold.co/600x400?text=Everyday+Backpack',
    createdAt: new Date(),
    ratings: 4.5,
  },
  {
    name: 'Insulated Water Bottle',
    description: 'A reusable stainless steel bottle that keeps drinks cold throughout the day.',
    price: 24.5,
    category: 'Home',
    stock: 40,
    imageUrls: 'https://placehold.co/600x400?text=Water+Bottle',
    createdAt: new Date(),
    ratings: 4.7,
  },
  {
    name: 'Wireless Headphones',
    description: 'Comfortable over-ear headphones with Bluetooth connectivity and clear sound.',
    price: 79,
    category: 'Electronics',
    stock: 15,
    imageUrls: 'https://placehold.co/600x400?text=Headphones',
    createdAt: new Date(),
    ratings: 4.3,
  },
  {
    name: 'Cotton T-Shirt',
    description: 'A soft everyday cotton T-shirt with a relaxed fit.',
    price: 19.99,
    category: 'Clothing',
    stock: 32,
    imageUrls: 'https://placehold.co/600x400?text=Cotton+T-Shirt',
    createdAt: new Date(),
    ratings: 4.2,
  },
  {
    name: 'Men’s Oxford Shirt', description: 'Men’s long sleeve cotton button-down shirt for smart casual days.', price: 34.99, category: 'Men’s Wear', stock: 28,
    imageUrls: 'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.6,
  },
  {
    name: 'Men’s Straight Fit Jeans', description: 'Classic men’s denim pants with a comfortable straight leg fit.', price: 44.5, category: 'Men’s Wear', stock: 21,
    imageUrls: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.4,
  },
  {
    name: 'Men’s Chino Trousers', description: 'Lightweight everyday trousers for work, weekends, and travel.', price: 39, category: 'Men’s Wear', stock: 18,
    imageUrls: 'https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.3,
  },
  {
    name: 'Men’s Weekend Shorts', description: 'Soft cotton casual shorts with useful side pockets.', price: 22.5, category: 'Men’s Wear', stock: 35,
    imageUrls: 'https://images.unsplash.com/photo-1560243563-062bfc001d68?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.2,
  },
  {
    name: 'Men’s Everyday Polo', description: 'Breathable piqué polo shirt with a relaxed everyday fit.', price: 26, category: 'Men’s Wear', stock: 30,
    imageUrls: 'https://images.unsplash.com/photo-1625910513413-5fc3e5e7d967?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.5,
  },
  {
    name: 'Women’s Floral Midi Dress', description: 'A breezy floral dress with a flattering midi length for day plans.', price: 52, category: 'Women’s Wear', stock: 16,
    imageUrls: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.7,
  },
  {
    name: 'Women’s Wide Leg Pants', description: 'High-rise wide leg trousers with a soft drape and easy fit.', price: 42, category: 'Women’s Wear', stock: 24,
    imageUrls: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.5,
  },
  {
    name: 'Women’s Pleated Skirt', description: 'A flowy pleated midi skirt that pairs easily with everyday tops.', price: 36.5, category: 'Women’s Wear', stock: 20,
    imageUrls: 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.4,
  },
  {
    name: 'Women’s Linen Shirt', description: 'Relaxed linen blend shirt with a soft texture and easy layering.', price: 38, category: 'Women’s Wear', stock: 19,
    imageUrls: 'https://images.unsplash.com/photo-1551163943-3f6a855d1153?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.3,
  },
  {
    name: 'Women’s Denim Shorts', description: 'Everyday high-waist denim shorts with a comfortable summer fit.', price: 28, category: 'Women’s Wear', stock: 26,
    imageUrls: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.1,
  },
  {
    name: 'Women’s Soft Cotton Tee', description: 'A breathable cotton t-shirt with a relaxed fit and clean finish.', price: 18.5, category: 'Women’s Wear', stock: 42,
    imageUrls: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.6,
  },
  {
    name: 'Everyday Canvas Sneakers', description: 'Lightweight low-top sneakers for everyday walks and casual outfits.', price: 48, category: 'Footwear', stock: 23,
    imageUrls: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.5,
  },
  {
    name: 'Soft Strap Sandals', description: 'Comfortable minimal sandals made for warm afternoons and holidays.', price: 31, category: 'Footwear', stock: 27,
    imageUrls: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.2,
  },
  {
    name: 'Daily Glow Face Serum', description: 'A lightweight hydrating face serum for a simple daily skincare routine.', price: 24, category: 'Beauty', stock: 34,
    imageUrls: 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.6,
  },
  {
    name: 'Ceramic Table Lamp', description: 'A warm bedside lamp with a calm silhouette and soft ambient light.', price: 58, category: 'Home', stock: 12,
    imageUrls: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.8,
  },
  {
    name: 'Soft Woven Throw', description: 'A cozy textured throw blanket for a sofa, reading chair, or bed.', price: 46, category: 'Home', stock: 17,
    imageUrls: 'https://images.unsplash.com/photo-1600369671236-e74521d4b6ad?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.7,
  },
  {
    name: 'Wireless Earbuds', description: 'Compact wireless earbuds with a charging case for music on the move.', price: 69, category: 'Electronics', stock: 14,
    imageUrls: 'https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.4,
  },
  {
    name: 'Minimal Smart Watch', description: 'A clean everyday smartwatch with activity tracking and notifications.', price: 96, category: 'Electronics', stock: 11,
    imageUrls: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.3,
  },
  {
    name: 'Crossbody Day Bag', description: 'A compact crossbody bag with room for the everyday essentials.', price: 41, category: 'Accessories', stock: 22,
    imageUrls: 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=85', createdAt: new Date(), ratings: 4.5,
  },
];

async function seed() {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is missing. Add it to backend/.env before running the seed.');
  }

  await mongoose.connect(process.env.MONGO_URI);

  // Keep the sample account safe to use in local development.
  const password = await bcrypt.hash('password123', 10);
  await User.updateOne(
    { email: 'demo@example.com' },
    { $setOnInsert: { name: 'Demo User', email: 'demo@example.com', password, role: 'user', verified: true } },
    { upsert: true }
  );

  // Optional local admin account. Define ADMIN_EMAIL and ADMIN_PASSWORD in .env.
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const adminHash = await bcrypt.hash(adminPassword, 10);
    await User.updateOne(
      { email: adminEmail },
      {
        $set: {
          name: process.env.ADMIN_NAME || 'ShopNest Admin',
          email: adminEmail,
          password: adminHash,
          role: 'admin',
          verified: true
        }
      },
      { upsert: true }
    );
    console.log(`Admin account is ready for ${adminEmail}.`);
  } else {
    console.log('Admin account skipped. Set ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env to create one.');
  }

  for (const product of sampleProducts) {
    await Product.updateOne({ name: product.name }, { $setOnInsert: product }, { upsert: true });
  }

  console.log(`Seed complete: demo user and ${sampleProducts.length} sample products are available.`);
}

seed()
  .catch((error) => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
 
