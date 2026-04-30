"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const adminLoginSchema = z.object({
  email: z.string().email("Invalid email format."),
  password: z.string().min(1, "Password is required."),
  adminToken: z.string().min(6, "Security token required."), // Extra layer for admin
});

type AdminLoginFormValues = z.infer<typeof adminLoginSchema>;

export default function AdminLogin() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormValues>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (data: AdminLoginFormValues) => {
    console.log("Authenticating Admin...", data);
    // Future: Send to FastAPI and redirect to Admin Dashboard
  };

  return (
    <div className="max-w-md mx-auto mt-24 p-8 bg-slate-900 rounded-xl border border-slate-800 shadow-xl">
      <div className="text-center mb-8">
        <div className="inline-block p-3 bg-slate-800 rounded-full mb-4">
          <span className="text-2xl">🛡️</span>
        </div>
        <h1 className="text-xl font-bold text-white">System Administration</h1>
        <p className="text-slate-400 mt-2 text-sm">Authorized personnel only.</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Admin Email</label>
          <input
            {...register("email")}
            type="email"
            className="w-full px-4 py-2 rounded-md bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {errors.email && <p className="text-rose-400 text-xs mt-1">{errors.email.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
          <input
            {...register("password")}
            type="password"
            className="w-full px-4 py-2 rounded-md bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {errors.password && <p className="text-rose-400 text-xs mt-1">{errors.password.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">Security Token</label>
          <input
            {...register("adminToken")}
            type="password"
            className="w-full px-4 py-2 rounded-md bg-slate-800 border border-slate-700 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          {errors.adminToken && <p className="text-rose-400 text-xs mt-1">{errors.adminToken.message}</p>}
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-2.5 px-4 rounded-md transition-colors mt-4"
        >
          {isSubmitting ? "Verifying..." : "Access Dashboard"}
        </button>
      </form>
    </div>
  );
}
