import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import { getToken } from "@/lib/auth-store";
import { Eye, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/users")({
  component: AdminUsers,
});

interface AdminUserRow {
  _id: string;
  name: string;
  email: string;
  mobile?: string;
  address?: string;
  city?: string;
  state?: string;
  areaType?: "urban" | "rural";
  role: "admin" | "user" | "citizen" | "worker";
  isActive: boolean;
  createdAt?: string;
  workerProfile?: { approvalStatus: string; points: number } | null;
}

function AdminUsers() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<AdminUserRow | null>(null);

  const loadUsers = async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);

      const res = await apiRequest<{ users: AdminUserRow[] }>(`/admin/users?${params.toString()}`, { token });
      setUsers(res.users || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [roleFilter, statusFilter]);

  const toggleStatus = async (u: AdminUserRow) => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await apiRequest<{ message: string; user: AdminUserRow }>(`/admin/users/${u._id}/status`, {
        method: "PUT",
        token,
        body: { isActive: !u.isActive },
      });
      setUsers((prev) => prev.map((x) => (x._id === u._id ? { ...x, isActive: res.user.isActive } : x)));
      toast.success(res.message);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update account status");
    }
  };

  const onDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    const token = getToken();
    if (!token) return;
    try {
      await apiRequest(`/admin/users/${id}`, { method: "DELETE", token });
      setUsers((prev) => prev.filter((u) => u._id !== id));
      toast.success("User deleted");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete user");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold">User Management</h1>
        <p className="text-muted-foreground mt-1">Search, filter, activate/deactivate Citizens and Sanitation Workers.</p>
      </div>

      <Card className="p-4 shadow-card flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadUsers();
          }}
          className="relative flex-1 min-w-[200px] flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search name, email, city, phone..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-secondary text-sm outline-none"
            />
          </div>
          <Button type="submit" size="sm">Search</Button>
        </form>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="px-3 py-1.5 rounded-lg bg-secondary text-sm">
          <option value="all">All roles</option>
          <option value="citizen">Citizens</option>
          <option value="worker">Workers</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-lg bg-secondary text-sm">
          <option value="all">All accounts</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </Card>

      <Card className="shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60">
              <tr className="text-xs text-muted-foreground uppercase tracking-wider text-left">
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4 hidden md:table-cell">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">City</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr className="border-t border-border/60"><td className="py-3 px-4" colSpan={6}>Loading users...</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr className="border-t border-border/60"><td className="py-3 px-4" colSpan={6}>No users found.</td></tr>
              )}
              {!loading && users.map((u) => (
                <tr key={u._id} className="border-t border-border/60">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-gradient-leaf flex items-center justify-center text-primary-foreground text-xs font-semibold">
                        {u.name.charAt(0)}
                      </div>
                      <div>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">{u.mobile || "-"}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">{u.email}</td>
                  <td className="py-3 px-4">
                    <span className="text-xs px-2 py-0.5 rounded-full bg-secondary capitalize">
                      {u.role === "user" ? "Citizen" : u.role}
                    </span>
                  </td>
                  <td className="py-3 px-4">{u.city || "-"}</td>
                  <td className="py-3 px-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${u.isActive ? "bg-primary-soft text-primary" : "bg-destructive/15 text-destructive"}`}>
                      {u.isActive ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right space-x-3">
                    <button type="button" onClick={() => setSelectedUser(u)} className="text-xs font-semibold text-foreground hover:underline inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                    <button type="button" onClick={() => toggleStatus(u)} className="text-xs font-semibold text-primary hover:underline">
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button type="button" onClick={() => onDelete(u._id, u.name)} className="text-xs font-semibold text-destructive hover:underline">
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-foreground/40 flex items-center justify-center p-4">
          <Card className="w-full max-w-md p-6 shadow-glow space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">User Profile</h3>
              <button type="button" onClick={() => setSelectedUser(null)} className="p-1 rounded hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="text-sm space-y-1.5">
              <div><strong>Name:</strong> {selectedUser.name}</div>
              <div><strong>Email:</strong> {selectedUser.email}</div>
              <div><strong>Phone:</strong> {selectedUser.mobile || "-"}</div>
              <div><strong>Address:</strong> {selectedUser.address || "-"}</div>
              <div><strong>City / State:</strong> {selectedUser.city}, {selectedUser.state}</div>
              <div><strong>Role:</strong> <span className="capitalize">{selectedUser.role === "user" ? "Citizen" : selectedUser.role}</span></div>
              <div><strong>Status:</strong> {selectedUser.isActive ? "Active" : "Deactivated"}</div>
              {selectedUser.workerProfile && (
                <div><strong>Worker Approval:</strong> <span className="capitalize">{selectedUser.workerProfile.approvalStatus}</span></div>
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
