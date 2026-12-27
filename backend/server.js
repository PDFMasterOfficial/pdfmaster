const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const path = require("path");
require("dotenv").config();

const { createClient } = require("@supabase/supabase-js");
console.log("URL received:", !!process.env.SUPABASE_URL);
console.log("SECRET received:", !!process.env.SUPABASE_SERVICE_ROLE_KEY);
const supabaseAdmin = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  }
);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({
  contentSecurityPolicy: false
}));

app.use(cors());
app.use(express.json());

/* PDFMASTER ADMIN AUTHENTICATION */

async function requireAdmin(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Please sign in."
      });
    }

    const token = authHeader.substring(7);

    const { data, error } =
      await supabaseAdmin.auth.getUser(token);

      console.log("TOKEN CHECK:", {
  hasUser: !!data?.user,
  error: error?.message || null
});

   if (error || !data.user) {
  console.error("SUPABASE TOKEN ERROR:", error);

  return res.status(401).json({
    success: false,
    message: error?.message || "Invalid login session."
  });
}

    const adminEmail =
      process.env.ADMIN_EMAIL?.trim().toLowerCase();

    const userEmail =
      data.user.email?.trim().toLowerCase();

    if (!adminEmail || userEmail !== adminEmail) {
      return res.status(403).json({
        success: false,
        message: "Admin access denied."
      });
    }

    req.adminUser = data.user;
    next();

  } catch (error) {
    console.error("Admin authentication error:", error);

    return res.status(500).json({
      success: false,
      message: "Admin authentication failed."
    });
  }
}

/* PDFMASTER ADMIN: VIEW PENDING PAYMENTS */

console.log("ADMIN PAYMENTS ROUTE REGISTERED");
app.get("/api/admin/payments", requireAdmin, async (req, res) => {
  try {
    const { data: payments, error } = await supabaseAdmin
      .from("payment_submissions")
      .select("*")
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const paymentsWithReceipts = await Promise.all(
      payments.map(async (payment) => {
        let receiptUrl = null;

        if (payment.receipt_url) {
          const { data, error: storageError } =
            await supabaseAdmin.storage
              .from("payment-receipts")
              .createSignedUrl(payment.receipt_url, 300);

          if (!storageError) {
            receiptUrl = data.signedUrl;
          }
        }

        return {
          ...payment,
          receiptUrl
        };
      })
    );

    res.json({
      success: true,
      payments: paymentsWithReceipts
    });

  } catch (error) {
    console.error("Admin payments error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to load payment submissions."
    });
  }
});

app.get("/api/test-admin", (req, res) => {
  res.json({
    success: true,
    message: "Correct PDFMASTER backend reached!"
  });
});

/* PDFMASTER PAYMENT APPROVAL */

app.patch("/api/admin/payments/:id/decision", requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    const { id } = req.params;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment decision."
      });
    }

    const { data, error } = await supabaseAdmin
      .from("payment_submissions")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    res.json({
      success: true,
      payment: data
    });

  } catch (error) {
    console.error("Payment decision error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to update payment."
    });
  }
});

/* PDFMASTER ADMIN OVERVIEW */

app.get("/api/admin/overview", requireAdmin, async (req, res) => {
  try {
    const [users, pending, approved] = await Promise.all([
      supabaseAdmin.from("profiles").select("*", { count: "exact", head: true }),
      supabaseAdmin.from("payment_submissions").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabaseAdmin.from("payment_submissions").select("*", { count: "exact", head: true }).eq("status", "approved")
    ]);

    if (users.error) throw users.error;
    if (pending.error) throw pending.error;
    if (approved.error) throw approved.error;

    res.json({
      success: true,
      totalRegisteredUsers: users.count || 0,
      pendingPayments: pending.count || 0,
      approvedPayments: approved.count || 0,
      activeSubscriptions: 0
    });

  } catch (error) {
    console.error("Admin overview error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load admin overview."
    });
  }
});

/* PDFMASTER ADMIN USERS */

app.get("/api/admin/users", requireAdmin, async (req, res) => {
  try {
    const { data, error } =
      await supabaseAdmin.auth.admin.listUsers({
        page: 1,
        perPage: 100
      });

    if (error) throw error;

    const users = data.users.map(user => ({
      id: user.id,
      email: user.email,
      full_name: user.user_metadata?.full_name || "",
      created_at: user.created_at
    }));

    res.json({
      success: true,
      users
    });

  } catch (error) {
    console.error("Admin users error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load users."
    });
  }
});

/* PDFMASTER ADMIN SUBSCRIPTIONS */

app.get("/api/admin/subscriptions", requireAdmin, async (req, res) => {
  res.json({
    success: true,
    subscriptions: []
  });
});

/* PDFMASTER BACKEND TEST */
app.get("/api/status", (req, res) => {
  res.json({
    success: true,
    message: "PDFMASTER backend is running!"
  });
});

/* SERVE THE PDFMASTER WEBSITE */
app.use(express.static(path.join(__dirname, "..")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "index.html"));
});

/* START SERVER */
app.listen(PORT, () => {
  console.log(`PDFMASTER server running on port ${PORT}`);
});
