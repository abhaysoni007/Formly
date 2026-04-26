# NxtForm API — cURL Reference

Base URL: `http://localhost:3001`  
Replace `<TOKEN>` with the JWT returned by signup/login.

---

## Auth

### Sign up
```bash
curl -s -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"name":"Ada Lovelace","email":"ada@example.com","password":"secret123"}' | jq
```

### Log in
```bash
curl -s -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"secret123"}' | jq
```

### Get current user
```bash
curl -s http://localhost:3001/api/auth/me \
  -H "Authorization: Bearer <TOKEN>" | jq
```

---

## Forms

### List your forms
```bash
curl -s http://localhost:3001/api/forms \
  -H "Authorization: Bearer <TOKEN>" | jq
```

### Create a form
```bash
curl -s -X POST http://localhost:3001/api/forms \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Customer Feedback",
    "description": "Tell us how we did.",
    "prompt": "Name, Email, Rating, Comments",
    "questions": [
      {"id":"q1","title":"Name","type":"short_text","required":true,"placeholder":"Your name"},
      {"id":"q2","title":"Email","type":"email","required":true,"placeholder":"you@example.com"},
      {"id":"q3","title":"Rating","type":"rating","required":false},
      {"id":"q4","title":"Comments","type":"long_text","required":false,"placeholder":"Any feedback…"}
    ],
    "theme": "warm",
    "status": "draft"
  }' | jq
```

### Get a form by ID
```bash
curl -s http://localhost:3001/api/forms/<FORM_ID> \
  -H "Authorization: Bearer <TOKEN>" | jq
```

### Get a form by slug (public — no auth)
```bash
curl -s http://localhost:3001/api/forms/slug/customer-feedback | jq
```

### Update a form
```bash
curl -s -X PUT http://localhost:3001/api/forms/<FORM_ID> \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status":"published"}' | jq
```

### Delete a form
```bash
curl -s -X DELETE http://localhost:3001/api/forms/<FORM_ID> \
  -H "Authorization: Bearer <TOKEN>" | jq
```

---

## Responses

### Submit a response (public — no auth needed)
```bash
curl -s -X POST http://localhost:3001/api/responses \
  -H "Content-Type: application/json" \
  -d '{
    "formId": "<FORM_ID>",
    "answers": [
      {"questionId":"q1","value":"Ada Lovelace"},
      {"questionId":"q2","value":"ada@example.com"},
      {"questionId":"q3","value":5},
      {"questionId":"q4","value":"Absolutely loved it!"}
    ]
  }' | jq
```

### List responses for a form (owner only)
```bash
curl -s http://localhost:3001/api/responses/form/<FORM_ID> \
  -H "Authorization: Bearer <TOKEN>" | jq
```

---

## Health check
```bash
curl -s http://localhost:3001/health | jq
```
