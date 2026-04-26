import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { sql } from "./db/client.js";
import { requireAuth } from "./middleware/auth.js";

const router = Router();
const SALT_ROUNDS = 12;

// ─── helpers ────────────────────────────────────────────────────────────────

function sign(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function validatePassword(password) {
  const errors = [];
  if (password.length < 8) errors.push("at least 8 characters");
  if (!/[A-Z]/.test(password)) errors.push("one uppercase letter");
  if (!/[a-z]/.test(password)) errors.push("one lowercase letter");
  if (!/[0-9]/.test(password)) errors.push("one number");
  if (!/[^A-Za-z0-9]/.test(password)) errors.push("one special character");
  return errors;
}

function slugify(s) {
  return (
    s
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "form"
  );
}

async function uniqueSlug(title, excludeId = null) {
  const base = slugify(title);
  let slug = base;
  let n = 1;
  while (true) {
    const rows = excludeId
      ? await sql`SELECT id FROM forms WHERE slug = ${slug} AND id != ${excludeId}`
      : await sql`SELECT id FROM forms WHERE slug = ${slug}`;
    if (rows.length === 0) return slug;
    slug = `${base}-${n++}`;
  }
}

// ─── Auth ────────────────────────────────────────────────────────────────────

// POST /api/auth/signup
router.post("/auth/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: "name, email and password are required" });
    }
    const passwordErrors = validatePassword(password);
    if (passwordErrors.length > 0) {
      return res.status(400).json({
        error: `Password must include ${passwordErrors.join(", ")}`,
      });
    }

    const existing = await sql`SELECT id FROM users WHERE email = ${email.toLowerCase()}`;
    if (existing.length > 0) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const [user] = await sql`
      INSERT INTO users (name, email, password_hash)
      VALUES (${name.trim()}, ${email.toLowerCase()}, ${password_hash})
      RETURNING id, name, email, created_at
    `;
    res.status(201).json({ token: sign(user.id), user });
  } catch (error) {
    console.error("Signup failed:", error);
    res.status(500).json({ error: "Signup failed" });
  }
});

// POST /api/auth/login
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email?.trim() || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const [user] = await sql`
      SELECT id, name, email, password_hash FROM users WHERE email = ${email.toLowerCase()}
    `;
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: "Invalid credentials" });

    const { password_hash, ...safeUser } = user;
    res.json({ token: sign(user.id), user: safeUser });
  } catch {
    res.status(500).json({ error: "Login failed" });
  }
});

// GET /api/auth/me
router.get("/auth/me", requireAuth, async (req, res) => {
  try {
    const [user] = await sql`
      SELECT id, name, email, created_at FROM users WHERE id = ${req.userId}
    `;
    if (!user) return res.status(404).json({ error: "User not found" });
    res.json({ user });
  } catch {
    res.status(500).json({ error: "Failed to fetch user" });
  }
});

// ─── Forms ───────────────────────────────────────────────────────────────────

// GET /api/forms — list authenticated user's forms
router.get("/forms", requireAuth, async (req, res) => {
  try {
    const forms = await sql`
      SELECT id, title, category, description, slug, prompt, questions, theme, status, owner_id, created_at, updated_at
      FROM forms
      WHERE owner_id = ${req.userId}
      ORDER BY created_at DESC
    `;
    res.json({ forms });
  } catch (error) {
    console.error("Failed to fetch forms:", error);
    res.status(500).json({ error: "Failed to fetch forms" });
  }
});

// POST /api/forms — create a new form
router.post("/forms", requireAuth, async (req, res) => {
  try {
    const {
      title,
      category = "Uncategorized",
      description = "",
      slug: rawSlug,
      prompt = "",
      questions = [],
      theme = "warm",
      status = "draft",
    } = req.body;

    if (!title?.trim()) return res.status(400).json({ error: "title is required" });

    const slug = await uniqueSlug(rawSlug || title);

    const [form] = await sql`
      INSERT INTO forms (title, category, description, slug, prompt, questions, theme, status, owner_id)
      VALUES (
        ${title.trim()},
        ${String(category).trim() || "Uncategorized"},
        ${description},
        ${slug},
        ${prompt},
        ${JSON.stringify(questions)},
        ${theme},
        ${status},
        ${req.userId}
      )
      RETURNING *
    `;
    res.status(201).json({ form });
  } catch (error) {
    console.error("Failed to create form:", error);
    res.status(500).json({ error: "Failed to create form" });
  }
});

// GET /api/forms/slug/:slug — public, for public form submission page
router.get("/forms/slug/:slug", async (req, res) => {
  try {
    const [form] = await sql`SELECT * FROM forms WHERE slug = ${req.params.slug}`;
    if (!form) return res.status(404).json({ error: "Form not found" });
    res.json({ form });
  } catch {
    res.status(500).json({ error: "Failed to fetch form" });
  }
});

// GET /api/forms/:id — get a single form (must be owner)
router.get("/forms/:id", requireAuth, async (req, res) => {
  try {
    const [form] = await sql`
      SELECT * FROM forms WHERE id = ${req.params.id} AND owner_id = ${req.userId}
    `;
    if (!form) return res.status(404).json({ error: "Form not found" });
    res.json({ form });
  } catch {
    res.status(500).json({ error: "Failed to fetch form" });
  }
});

// PUT /api/forms/:id — update form (must be owner)
router.put("/forms/:id", requireAuth, async (req, res) => {
  try {
    const [existing] = await sql`
      SELECT * FROM forms WHERE id = ${req.params.id} AND owner_id = ${req.userId}
    `;
    if (!existing) return res.status(404).json({ error: "Form not found" });

    const { title, category, description, slug: rawSlug, prompt, questions, theme, status } = req.body;

    const slug =
      rawSlug && rawSlug !== existing.slug
        ? await uniqueSlug(rawSlug, req.params.id)
        : existing.slug;

    const [form] = await sql`
      UPDATE forms SET
        title       = ${title ?? existing.title},
        category    = ${(typeof category === "string" && category.trim()) ? category.trim() : existing.category ?? "Uncategorized"},
        description = ${description ?? existing.description},
        slug        = ${slug},
        prompt      = ${prompt ?? existing.prompt},
        questions   = ${JSON.stringify(questions ?? existing.questions)},
        theme       = ${theme ?? existing.theme},
        status      = ${status ?? existing.status}
      WHERE id = ${req.params.id}
      RETURNING *
    `;
    res.json({ form });
  } catch (error) {
    console.error("Failed to update form:", error);
    res.status(500).json({ error: "Failed to update form" });
  }
});

// DELETE /api/forms/:id — delete form (must be owner)
router.delete("/forms/:id", requireAuth, async (req, res) => {
  try {
    const result = await sql`
      DELETE FROM forms WHERE id = ${req.params.id} AND owner_id = ${req.userId} RETURNING id
    `;
    if (result.length === 0) return res.status(404).json({ error: "Form not found" });
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete form" });
  }
});

// ─── Responses ───────────────────────────────────────────────────────────────

// POST /api/responses — public, submit a response to a published form
router.post("/responses", async (req, res) => {
  try {
    const { formId, answers } = req.body;
    if (!formId || !Array.isArray(answers)) {
      return res.status(400).json({ error: "formId and answers array are required" });
    }

    const [form] = await sql`SELECT id, status FROM forms WHERE id = ${formId}`;
    if (!form) return res.status(404).json({ error: "Form not found" });
    if (form.status !== "published") {
      return res.status(403).json({ error: "Form is not published" });
    }

    const [response] = await sql`
      INSERT INTO responses (form_id, answers)
      VALUES (${formId}, ${JSON.stringify(answers)})
      RETURNING *
    `;
    res.status(201).json({ response });
  } catch {
    res.status(500).json({ error: "Failed to submit response" });
  }
});

// GET /api/responses/form/:formId — list responses (must be form owner)
router.get("/responses/form/:formId", requireAuth, async (req, res) => {
  try {
    const [form] = await sql`
      SELECT id FROM forms WHERE id = ${req.params.formId} AND owner_id = ${req.userId}
    `;
    if (!form) return res.status(404).json({ error: "Form not found" });

    const responses = await sql`
      SELECT * FROM responses WHERE form_id = ${req.params.formId} ORDER BY created_at DESC
    `;
    res.json({ responses });
  } catch {
    res.status(500).json({ error: "Failed to fetch responses" });
  }
});

export default router;
