"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { QrCode, Search, ChevronRight, TrendingUp, TrendingDown } from "lucide-react";
import type { Transaction } from "@/lib/api";
import { formatCurrency } from "@/lib/api";
import { transactionNetUsd } from "@/lib/transactionDisplay";

type ChartDay = { date: string; transactions: number; revenue: number };

type Props = {
  analytics: {
    totalTransactions: number;
    totalRevenue: number;
    totalPlatformFees: number;
  };
  transactions: Transaction[];
  chartData: ChartDay[];
  onOpenPaymentTab: () => void;
  onOpenVendorQr: () => void;
  onViewAllTransactions: () => void;
};

const NETWORK_LABELS = ["Stablecoins", "Solana", "Other chains"];
const NETWORK_COLORS = ["#1334fc", "#57baff", "#6180dc"];

function networkBucket(tx: Transaction): number {
  const sym = (tx.inputToken?.symbol || "USDC").toUpperCase();
  if (sym === "USDC" || sym === "USDT") return 0;
  if (sym === "SOL") return 1;
  return 2;
}

export function MerchantOverviewView({
  analytics,
  transactions,
  chartData,
  onOpenPaymentTab,
  onOpenVendorQr,
  onViewAllTransactions,
}: Props) {
  const [days, setDays] = useState(30);

  const recent = useMemo(() => {
    const cutoff = Date.now() - days * 86400000;
    return transactions.filter((tx) => new Date(tx.createdAt).getTime() >= cutoff);
  }, [transactions, days]);

  const networkStats = useMemo(() => {
    const counts = [0, 0, 0];
    recent.forEach((tx) => {
      counts[networkBucket(tx)] += 1;
    });
    const total = Math.max(recent.length, 1);
    return counts.map((c, i) => ({
      label: NETWORK_LABELS[i],
      count: c,
      pct: (100 * c) / total,
      color: NETWORK_COLORS[i],
    }));
  }, [recent]);

  const netSeries = useMemo(() => {
    const buckets: Record<string, number> = {};
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      buckets[key] = 0;
    }
    recent.forEach((tx) => {
      const key = new Date(tx.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      if (key in buckets) buckets[key] += transactionNetUsd(tx);
    });
    return Object.entries(buckets).map(([date, revenue]) => ({ date, revenue }));
  }, [recent, days]);

  const revenueTotal = recent.reduce((s, tx) => s + transactionNetUsd(tx), 0);

  let angle = 0;
  const pieStops = networkStats
    .map((s) => {
      const start = angle;
      angle += s.pct;
      return `${s.color} ${start}% ${angle - 0.65}%, var(--c) ${angle - 0.65}% ${angle}%`;
    })
    .join(", ");

  return (
    <>
      <div className="dashboard-intro card tilt-card reveal">
        <div className="intro-copy">
          <span className="eyebrow">MERCHANT OPERATING LAYER</span>
          <h2>
            Good business starts
            <br />
            <span>with a smoother checkout.</span>
          </h2>
          <p>Manage in-person crypto payments, stablecoin payouts and SLICE rewards from one workspace.</p>
          <div className="intro-actions">
            <button type="button" className="btn primary magnetic" onClick={onOpenVendorQr}>
              <QrCode size={17} />
              Create payment QR
            </button>
            <button type="button" className="btn ghost-btn" onClick={onOpenPaymentTab}>
              <Search size={16} />
              Payment workspace
            </button>
          </div>
          <div className="intro-meta">
            <span>
              <i />
              USDC &amp; USDT payouts
            </span>
            <span>
              <i />
              Multi-chain checkout
            </span>
            <span>
              <i />
              SLICE loyalty
            </span>
          </div>
        </div>
        <div className="intro-orbit hero-parallax">
          <div className="hero-orbit-ring ring-one" />
          <div className="hero-orbit-ring ring-two" />
          <div className="intro-logo">
            <Image src="/merchant/slicepay.webp" alt="SlicePay" width={59} height={59} />
          </div>
          <span className="orbit-chip chip-usdc">
            <Image src="/merchant/assets/USDC.svg" alt="" width={24} height={24} />
            <b>USDC</b>
          </span>
          <span className="orbit-chip chip-sol">
            <Image src="/merchant/assets/SOL.svg" alt="" width={24} height={24} />
            <b>SOL</b>
          </span>
          <span className="orbit-chip chip-usdt">
            <Image src="/merchant/assets/USDT.svg" alt="" width={24} height={24} />
            <b>USDT</b>
          </span>
        </div>
        <div className="intro-shimmer" />
      </div>

      <div className="grid" style={{ marginBottom: 14 }}>
        {[
          { title: "Net revenue", value: formatCurrency(analytics.totalRevenue), sub: "After all fees" },
          { title: "Transactions", value: analytics.totalTransactions.toLocaleString(), sub: "All time" },
          {
            title: "Platform fees paid",
            value: formatCurrency(analytics.totalPlatformFees),
            sub: "1.6% of volume",
          },
        ].map((m) => (
          <div className="metric card reveal" key={m.title}>
            <div className="row">
              <span className="box" style={{ background: "var(--p)", color: "var(--brand)" }}>
                <TrendingUp size={16} />
              </span>
              {m.title}
            </div>
            <div className="big pop-number">{m.value}</div>
            <small>{m.sub}</small>
          </div>
        ))}
      </div>

      <div className="bento">
        <article className="card distribution tilt-card reveal">
          <div className="row between">
            <h2>Payment networks</h2>
          </div>
          <div className="pie">
            <div>
              <div className="ring" style={{ background: `conic-gradient(${pieStops})` }}>
                <div className="hole">
                  <b className="pop-number">{recent.length.toLocaleString()}</b>
                  <small>Payments ({days}d)</small>
                </div>
              </div>
            </div>
            <div className="keys">
              {networkStats.map((s) => (
                <div className="row" key={s.label}>
                  <span className="dotline" style={{ ["--color" as string]: s.color }}>
                    {s.label}
                  </span>
                  <b>{s.pct.toFixed(1)}%</b>
                </div>
              ))}
            </div>
          </div>
        </article>

        <article className="card volume reveal">
          <div className="row between">
            <h2>Transactions</h2>
            <small>Last 7 days</small>
          </div>
          <div style={{ height: 200, marginTop: 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--l)" />
                <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(v) => String(v).split(",")[0]} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="transactions" fill="#337dff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="card trend reveal">
          <div className="row between">
            <h2>Net revenue</h2>
            <div className="row periods">
              {[7, 30, 90].map((n) => (
                <button
                  key={n}
                  type="button"
                  className={n === days ? "on" : ""}
                  onClick={() => setDays(n)}
                >
                  {n}D
                </button>
              ))}
            </div>
          </div>
          <div className="row">
            <strong className="pop-number">{formatCurrency(revenueTotal)}</strong>
            <span className="badge">
              <TrendingUp size={14} />
              {days}d window
            </span>
          </div>
          <div style={{ height: 120, marginTop: 12, position: "relative" }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={netSeries}>
                <defs>
                  <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#338aff" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#338aff" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Area type="monotone" dataKey="revenue" stroke="#338aff" fill="url(#netGrad)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>

        <article className="card fees reveal">
          <div className="row between">
            <h2>In-person fee</h2>
            <small>1.9% total</small>
          </div>
          <div className="stack card-stack">
            <div className="glass">
              <div className="row between">
                <b>SlicePay</b>
              </div>
              <div>
                <small>Total business fee</small>
                <strong>1.9%</strong>
              </div>
              <div className="row between">
                <span>Employee share of platform fee</span>
                <span>0.3%</span>
              </div>
              <small>0.3% of the 1.9% platform fee is allocated to the employee who facilitated the sale.</small>
            </div>
          </div>
          <a className="fee-learn" href="https://slicechain.io/#for-businesses" target="_blank" rel="noopener noreferrer">
            Learn how fees work <ChevronRight size={14} />
          </a>
        </article>
      </div>

      <div className="card table reveal">
        <div className="row between">
          <h2>Recent transactions</h2>
          <button type="button" className="btn" onClick={onViewAllTransactions}>
            View all
          </button>
        </div>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                <th>Transaction</th>
                <th className="hide">Date</th>
                <th>Status</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ textAlign: "center", padding: 24 }}>
                    No transactions yet.
                  </td>
                </tr>
              ) : (
                transactions.slice(0, 5).map((tx) => (
                  <tr key={tx._id}>
                    <td>
                      <b>{tx._id.slice(0, 12)}…</b>
                    </td>
                    <td className="hide muted">{new Date(tx.createdAt).toLocaleString()}</td>
                    <td>
                      <span className={`badge ${tx.status === "completed" ? "" : "negative"}`}>
                        {tx.status === "completed" ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {tx.status}
                      </span>
                    </td>
                    <td>
                      <b>{formatCurrency(tx.amount || 0)}</b>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}