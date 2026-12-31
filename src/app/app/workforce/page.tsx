"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, FileText, Plus, UserPlus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

interface WorkforceData {
  employees: Array<{ id: string; employeeCode: string; name: string; designation: string; workerClass: string; jurisdictionCode: string; shiftName: string; status: string; outlet: { outletCode: string } }>;
  attendance: Array<{ id: string; eventType: string; method: string; timestamp: string; approvalStatus: string; employee: { name: string; employeeCode: string } }>;
  tasks: Array<{ id: string; title: string; category: string; priority: string; status: string; employee?: { name: string } }>;
  leaves: Array<{ id: string; fromDate: string; toDate: string; reason: string; status: string; employee: { name: string; employeeCode: string } }>;
  riders: Array<{ id: string; riderCode: string; name: string; vehicleType: string; isOnShift: boolean; codCashInHand: number; assets: Array<{ assetType: string; serialNumber: string }> }>;
}

export default function WorkforcePage() {
  const [data, setData] = useState<WorkforceData | null>(null);
  const [msg, setMsg] = useState("");
  const [taskTitle, setTaskTitle] = useState("");
  const [meetingTitle, setMeetingTitle] = useState("");
  const [meetingLink, setMeetingLink] = useState("https://meet.google.com/aurevia-daily-sync");
  const [newEmp, setNewEmp] = useState({
    name: "",
    designation: "Dai / Midwife Support (5 Yrs Exp)",
    workerClass: "SUPPORT_CLINICAL_AIDE",
    shiftName: "DAY_SHIFT (08:00-16:00)",
  });

  async function load() {
    const res = await fetch("/api/v1/workforce");
    const json = await res.json();
    if (json.ok) setData(json.data);
  }

  useEffect(() => {
    load();
  }, []);

  async function clock(employeeId: string, eventType: "CLOCK_IN" | "CLOCK_OUT") {
    const res = await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "ATTENDANCE", employeeId, eventType, method: "WEB_PIN" }),
    });
    const json = await res.json();
    setMsg(json.ok ? `Logged ${eventType}.` : json.error?.message || json.message);
    if (json.ok) load();
  }

  async function scheduleMeeting(e: React.FormEvent) {
    e.preventDefault();
    if (!meetingTitle.trim()) return;
    const fullTitle = `${meetingTitle.trim()} • ${meetingLink.trim() || "In-Person"}`;
    const res = await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TASK", title: fullTitle, category: "MEETING", priority: "HIGH" }),
    });
    const json = await res.json();
    if (json.ok) {
      setMeetingTitle("");
      setMsg("Team meeting scheduled! Employees can now attend and mark attendance.");
      load();
    }
  }

  async function createEmployee(e: React.FormEvent) {
    e.preventDefault();
    if (!newEmp.name.trim()) return;
    const res = await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "CREATE_EMPLOYEE", ...newEmp }),
    });
    const json = await res.json();
    if (json.ok) {
      setNewEmp({ ...newEmp, name: "" });
      setMsg(`Added ${json.data.name} (${json.data.designation}).`);
      load();
    } else {
      setMsg(json.error?.message || "Could not create employee.");
    }
  }

  async function markAllMeetingAttendance(title: string) {
    const res = await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "MEETING_ATTEND_ALL", meetingTitle: title }),
    });
    const json = await res.json();
    if (json.ok) {
      setMsg(`Marked meeting attendance for ${json.data.attendeeCount} active employees.`);
      load();
    }
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TASK", title: taskTitle, category: "OPERATIONS", priority: "NORMAL" }),
    });
    setTaskTitle("");
    load();
  }

  async function toggleTask(id: string, status: string) {
    await fetch("/api/v1/workforce", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "TASK_STATUS", id, status }),
    });
    load();
  }

  return (
    <AppShell
      title="Workforce, Attendance, Tasks & Rider Fleet"
      subtitle="Multi-category worker classification (v4.0 §9.1) • Immutable attendance events • Uniform & asset serials"
    >
      {msg && <div className="mb-4 rounded-lg bg-emerald-light border border-emerald-border px-4 py-2 text-xs font-semibold text-emerald-brand">{msg}</div>}

      {data && (
        <div className="space-y-6">
          {/* Add Hospital / Store / Support Employee (Dai, Safai Karmi, Ward Boy, Nurse, Pharmacist) */}
          <form onSubmit={createEmployee} className="glass-3d p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-navy flex items-center gap-1.5">
              <UserPlus className="h-4 w-4 text-emerald-brand" /> Add Hospital, Clinic &amp; Store Staff (All Categories + Experience)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 items-end">
              <div>
                <label className="label">Full Name</label>
                <input
                  className="input text-xs"
                  value={newEmp.name}
                  onChange={(e) => setNewEmp({ ...newEmp, name: e.target.value })}
                  placeholder="Sunita Devi / Ramesh Kumar"
                  required
                />
              </div>
              <div>
                <label className="label">Role &amp; Experience</label>
                <select
                  className="input text-xs"
                  value={newEmp.designation}
                  onChange={(e) => setNewEmp({ ...newEmp, designation: e.target.value })}
                >
                  <option value="Dai / Midwife Support (5 Yrs Exp)">Dai / Midwife Support (5 Yrs Exp)</option>
                  <option value="Safai Karmi / Hospital Housekeeping (3 Yrs Exp)">Safai Karmi / Housekeeping (3 Yrs Exp)</option>
                  <option value="Ward Boy / Aya Caregiver (4 Yrs Exp)">Ward Boy / Aya Caregiver (4 Yrs Exp)</option>
                  <option value="Staff Nurse / ANM / GNM (3 Yrs Exp)">Staff Nurse / ANM / GNM (3 Yrs Exp)</option>
                  <option value="Registered Pharmacist (R.Ph)">Registered Pharmacist (R.Ph)</option>
                  <option value="Lab Phlebotomist / Technician">Lab Phlebotomist / Technician</option>
                  <option value="Physiotherapist (BPT)">Physiotherapist (BPT)</option>
                  <option value="Security Guard (Hospital)">Security Guard (Hospital)</option>
                  <option value="Cashier / Counter POS">Cashier / Counter POS</option>
                </select>
              </div>
              <div>
                <label className="label">Shift</label>
                <input
                  className="input text-xs"
                  value={newEmp.shiftName}
                  onChange={(e) => setNewEmp({ ...newEmp, shiftName: e.target.value })}
                />
              </div>
              <button type="submit" className="btn-primary py-2.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add Staff Member
              </button>
            </div>
          </form>

          <div className="glass-3d p-5">
            <h2 className="text-sm font-extrabold text-navy mb-3">Employee Directory, Attendance, Offer Letters &amp; Salary Slips</h2>
            <div className="table-wrap">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Employee</th>
                    <th className="th">Worker Class (v4.0)</th>
                    <th className="th">State / Shift</th>
                    <th className="th">Status</th>
                    <th className="th">Clock Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data.employees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="td text-xs">
                        <div className="font-bold text-navy">{emp.name}</div>
                        <div className="text-[10px] text-slate-500">{emp.employeeCode} • {emp.designation}</div>
                      </td>
                      <td className="td text-xs">{emp.workerClass.replace(/_/g, " ")}</td>
                      <td className="td text-xs">{emp.jurisdictionCode} • {emp.shiftName}</td>
                      <td className="td"><StatusBadge status={emp.status} /></td>
                      <td className="td">
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => clock(emp.id, "CLOCK_IN")} className="btn-primary py-1 px-2.5 text-[10px]"><Clock className="h-3 w-3" />In</button>
                          <button onClick={() => clock(emp.id, "CLOCK_OUT")} className="btn-secondary py-1 px-2.5 text-[10px]">Out</button>
                          <Link
                            href={`/documents-studio?tpl=salary-slip&name=${encodeURIComponent(emp.name)}&role=${encodeURIComponent(emp.designation)}&code=${encodeURIComponent(emp.employeeCode)}`}
                            className="btn-gold py-1 px-2 text-[10px]"
                          >
                            <FileText className="h-3 w-3" /> Salary Slip
                          </Link>
                          <Link
                            href={`/documents-studio?tpl=offer-letter&name=${encodeURIComponent(emp.name)}&role=${encodeURIComponent(emp.designation)}&code=${encodeURIComponent(emp.employeeCode)}`}
                            className="btn-navy py-1 px-2 text-[10px]"
                          >
                            Offer Letter
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Team Meetings & All-Staff Attendance Hub */}
          <div className="glass-3d p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-extrabold text-navy">Team Meetings &amp; All-Staff Attendance Hub</h2>
                <p className="text-[11px] text-slate-500">Schedule daily huddles, SOP trainings &amp; franchise syncs; track employee attendance.</p>
              </div>
              <button
                type="button"
                onClick={() => markAllMeetingAttendance(meetingTitle || "Daily Store & Clinical Sync")}
                className="btn-gold py-1.5 px-3 text-xs"
              >
                Mark All Staff Attended
              </button>
            </div>
            <form onSubmit={scheduleMeeting} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div className="sm:col-span-5">
                <label className="label">Meeting Title &amp; Time</label>
                <input
                  className="input text-xs"
                  value={meetingTitle}
                  onChange={(e) => setMeetingTitle(e.target.value)}
                  placeholder="Morning SOP & Cold-Chain Huddle (09:30 AM)"
                  required
                />
              </div>
              <div className="sm:col-span-5">
                <label className="label">Video / Room Link</label>
                <input
                  className="input text-xs font-mono"
                  value={meetingLink}
                  onChange={(e) => setMeetingLink(e.target.value)}
                />
              </div>
              <button type="submit" className="sm:col-span-2 btn-primary py-2.5 text-xs">
                <Plus className="h-3.5 w-3.5" /> Schedule
              </button>
            </form>
            <div className="space-y-2">
              {data.tasks.filter((t) => t.category === "MEETING").length === 0 ? (
                <p className="text-xs text-slate-500">No meetings scheduled yet. Create one above for all employees.</p>
              ) : (
                data.tasks
                  .filter((t) => t.category === "MEETING")
                  .map((m) => (
                    <div key={m.id} className="rounded-xl border border-emerald-border/70 bg-emerald-light/30 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-navy">{m.title}</div>
                        <div className="text-[10px] text-slate-500">Status: {m.status}</div>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => markAllMeetingAttendance(m.title)}
                          className="btn-primary py-1 px-2.5 text-[10px]"
                        >
                          Attend (All Staff)
                        </button>
                        {m.status !== "DONE" && (
                          <button
                            type="button"
                            onClick={() => toggleTask(m.id, "DONE")}
                            className="btn-secondary py-1 px-2.5 text-[10px]"
                          >
                            Close Meeting
                          </button>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Tasks */}
            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy">Operational Task Board</h2>
              <form onSubmit={addTask} className="flex gap-2">
                <input className="input text-xs" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="New shift / compliance / inventory task..." />
                <button type="submit" className="btn-primary py-2 px-3 text-xs"><Plus className="h-4 w-4" /></button>
              </form>
              <div className="space-y-2">
                {data.tasks.map((t) => (
                  <div key={t.id} className="rounded-lg border p-3 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-navy">{t.title}</div>
                      <div className="text-[10px] text-slate-500">{t.category} • {t.priority}</div>
                    </div>
                    <select className="input py-1 text-[11px] w-28" value={t.status} onChange={(e) => toggleTask(t.id, e.target.value)}>
                      <option value="OPEN">OPEN</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="DONE">DONE</option>
                    </select>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Attendance */}
            <div className="glass-3d p-5 space-y-3">
              <h2 className="text-sm font-extrabold text-navy">Recent Attendance Log</h2>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {data.attendance.map((a) => (
                  <div key={a.id} className="rounded-lg bg-slate-50 border p-2.5 flex items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-navy">{a.employee.name}</span> — <span className="font-mono text-[11px]">{a.eventType}</span>
                      <div className="text-[10px] text-slate-500">{formatDateTime(a.timestamp)} • {a.method}</div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusBadge status={a.approvalStatus} />
                      {a.approvalStatus === "PENDING_APPROVAL" && (
                        <>
                          <button onClick={async () => { await fetch("/api/v1/workforce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "DECIDE_ATTENDANCE", id: a.id, status: "APPROVED" }) }); load(); }} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-light text-emerald-brand">✓</button>
                          <button onClick={async () => { await fetch("/api/v1/workforce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "DECIDE_ATTENDANCE", id: a.id, status: "REJECTED" }) }); load(); }} className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700">✕</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Leave Requests */}
          <div className="glass-3d p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-navy">Leave Requests & Approvals ({data.leaves.length})</h2>
              {data.employees[0] && (
                <button
                  onClick={async () => {
                    const reason = window.prompt("Leave reason:", "Personal leave");
                    if (!reason) return;
                    const res = await fetch("/api/v1/workforce", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        kind: "REQUEST_LEAVE",
                        employeeId: data.employees[0].id,
                        fromDate: new Date(Date.now() + 86400000).toISOString(),
                        toDate: new Date(Date.now() + 2 * 86400000).toISOString(),
                        reason,
                      }),
                    });
                    const j = await res.json();
                    setMsg(j.ok ? "Leave request submitted." : j.message);
                    if (j.ok) load();
                  }}
                  className="btn-secondary py-1.5 px-3 text-xs"
                >
                  + Request Leave
                </button>
              )}
            </div>
            {data.leaves.length === 0 ? (
              <p className="text-xs text-slate-500">No leave requests submitted yet.</p>
            ) : (
              <div className="space-y-2">
                {data.leaves.map((lv) => (
                  <div key={lv.id} className="rounded-lg border p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-bold text-navy">{lv.employee.name} ({lv.employee.employeeCode})</div>
                      <div className="text-[11px] text-slate-600">{lv.reason}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={lv.status} />
                      {lv.status === "PENDING" && (
                        <>
                          <button onClick={async () => { await fetch("/api/v1/workforce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "DECIDE_LEAVE", id: lv.id, status: "APPROVED" }) }); load(); }} className="btn-primary py-1 px-2 text-[10px]">Approve</button>
                          <button onClick={async () => { await fetch("/api/v1/workforce", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "DECIDE_LEAVE", id: lv.id, status: "REJECTED" }) }); load(); }} className="btn-danger py-1 px-2 text-[10px]">Reject</button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
