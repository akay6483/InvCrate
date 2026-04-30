# InvCrate Frontend UI Summary

The frontend mock UI has already been created with Next.js 14, TypeScript, TailwindCSS, TanStack Query, React Hook Form, and Zod.

Current mock UI areas:
- Customer catalog/product browsing
- Product detail page
- Customer login
- Admin login
- Customer account/dashboard
- Admin dashboard
- Admin inventory page
- Admin reservations page
- Admin enquiries page

Backend concepts visible in UI:
- Products have SKU, name, brand, category, description, price, image, stock, availability.
- Admin can view/manage inventory.
- Admin can view reservations.
- Admin can view enquiries.
- Customers can browse products.
- Customers can reserve products.
- Customers can submit product enquiries.
- ProductEnquiry.message is intended as the stored XSS demonstration field.

Important frontend coordination rule:
- Do not implement or modify Next.js `/api/auth` BFF cookie routes from backend tasks.
- Backend should expose JSON API routes only.
- Later, frontend should consume generated TypeScript types from FastAPI OpenAPI.
