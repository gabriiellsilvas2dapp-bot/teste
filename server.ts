import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { requireAuth, AuthRequest } from './src/middleware/auth.ts';
import { db } from './src/db/index.ts';
import { transactions, users, promotions } from './src/db/schema.ts';
import { eq, desc, sql } from 'drizzle-orm';
import { adminAuth } from './src/lib/firebase-admin.ts';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API Routes ---
  
  // Health
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Get current user details and transactions
  app.get("/api/customer", requireAuth, async (req: AuthRequest, res) => {
    try {
      const user = req.dbUser;
      
      const userTransactions = await db.select()
        .from(transactions)
        .where(eq(transactions.userId, user.id))
        .orderBy(desc(transactions.createdAt))
        .limit(20);
        
      const activePromotions = await db.select().from(promotions);

      res.json({
        customer: user,
        transactions: userTransactions,
        promotions: activePromotions,
      });
    } catch (error: any) {
      console.error("Database query failed:", error);
      res.status(500).json({ error: "Failed to fetch customer data", details: error.message });
    }
  });
  
  // Admin endpoints (simulated basic security by role)
  // In a real app, verify role='admin'
  app.get("/api/admin/dashboard", requireAuth, async (req: AuthRequest, res) => {
    try {
      const allTransactions = await db.select().from(transactions).orderBy(desc(transactions.createdAt)).limit(50);
      const allUsers = await db.select().from(users).where(eq(users.role, 'customer')).orderBy(desc(users.createdAt));
      
      res.json({
        transactions: allTransactions,
        customers: allUsers,
      });
    } catch (error: any) {
      console.error("Database query failed:", error);
      res.status(500).json({ error: "Failed to fetch admin data", details: error.message });
    }
  });

  app.post("/api/admin/customers", requireAuth, async (req: AuthRequest, res) => {
    try {
      const { name, email, phone } = req.body;
      const uid = 'CUST-' + Math.random().toString(36).substr(2, 9).toUpperCase(); // Generate a unique ID for manual registration

      await db.insert(users).values({
        uid,
        name,
        email,
        phone,
        role: 'customer',
        points: 0
      });

      res.json({ success: true, uid });
    } catch (error: any) {
      console.error("Database query failed:", error);
      res.status(500).json({ error: "Failed to create customer", details: error.message });
    }
  });

  app.delete("/api/admin/customers/:uid", requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.params.uid;
      
      if (req.dbUser.uid === uid) {
        return res.status(400).json({ error: "Você não pode apagar sua própria conta de acesso." });
      }
      
      const userRows = await db.select().from(users).where(eq(users.uid, uid));
      if (userRows.length === 0) {
        return res.status(404).json({ error: "Customer not found" });
      }
      
      const customerId = userRows[0].id;
      
      // Delete transactions first (due to foreign key constraint)
      await db.delete(transactions).where(eq(transactions.userId, customerId));
      
      // Delete user
      await db.delete(users).where(eq(users.id, customerId));
      
      // Also delete from Firebase Auth if it's a real Firebase user
      if (!uid.startsWith('CUST-')) {
        try {
          await adminAuth.deleteUser(uid);
        } catch (authErr) {
          console.warn("Could not delete from Firebase Auth:", authErr);
        }
      }
      
      res.json({ success: true });
    } catch (error: any) {
      console.error("Database delete failed:", error);
      res.status(500).json({ error: "Failed to delete customer", details: error.message });
    }
  });

  // Admin creating a transaction
  app.post("/api/admin/transaction", requireAuth, async (req: AuthRequest, res) => {
    try {
      const { customerUid, type, purchaseAmount, pointsAmount, description } = req.body;
      
      // Find customer
      const customerRows = await db.select().from(users).where(eq(users.uid, customerUid));
      if (customerRows.length === 0) {
        return res.status(404).json({ error: "Customer not found" });
      }
      const customer = customerRows[0];
      
      // Create transaction
      await db.insert(transactions).values({
        userId: customer.id,
        type,
        purchaseAmount,
        pointsAmount,
        description
      });
      
      // Update user points
      const pointChange = type === 'earn' ? pointsAmount : -pointsAmount;
      await db.update(users)
        .set({ points: sql`${users.points} + ${pointChange}` })
        .where(eq(users.id, customer.id));
        
      res.json({ success: true });
    } catch (error: any) {
      console.error("Database query failed:", error);
      res.status(500).json({ error: "Failed to create transaction", details: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
