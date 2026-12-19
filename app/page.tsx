"use client";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabaseClient";

type Note = {
  id: string; title?: string | null; content: string;
  tags: string[]; color: string; pinned: boolean;
  createdAt: string; updatedAt: string;
};

const COLORS: Record<string,string> = {
  default: "bg-zinc-900 border-zinc-800",
  violet: "bg-violet-950/60 border-violet-800",
  emerald: "bg-emerald-950/60 border-emerald-800",
  amber: "bg-amber-950/60 border-amber-800",
  rose: "bg-rose-950/60 border-rose-800",
  sky: "bg-sky-950/60 border-sky-800",
};

// Supabase returns snake_case, the UI uses camelCase
function mapNote(row: any): Note {
  return {
    id: row.id,
    title: row.title,
    content: row.content || "",
    tags: row.tags || [],
    color: row.color || "default",
    pinned: !!row.pinned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function OnlineIcon({ online }: { online: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-xs font-medium" title={online ? "Online / Connected" : "Offline"}>
      <span className="relative flex h-3 w-3">
        {online && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />}
        <span className={`relative inline-flex rounded-full h-3 w-3 ${online ? "bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,0.8)]" : "bg-rose-500"}`} />
      </span>
      <span className={online ? "text-emerald-300" : "text-rose-300"}>{online ? "Online" : "Offline"}</span>
    </span>
  );
}

export default function Home() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [color, setColor] = useState("default");
  const [editing, setEditing] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [view, setView] = useState<"card"|"list">(() =>
    typeof window !== "undefined" && localStorage.getItem("notes-view") === "list" ? "list" : "card"
  );
  useEffect(() => { localStorage.setItem("notes-view", view); }, [view]);

  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authMsg, setAuthMsg] = useState("");
  const [online, setOnline] = useState(() => typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setAuthLoading(false); });
    const { data: l } = supabase.auth.onAuthStateChange((_e, session) => { setUser(session?.user ?? null); setAuthLoading(false); });
    return () => l.subscription.unsubscribe();
  }, []);

  async function signIn(e: React.FormEvent) {
    e.preventDefault(); setAuthError(""); setAuthMsg("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthError(error.message);
  }
  async function signUp() {
    setAuthError(""); setAuthMsg("");
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) setAuthError(error.message);
    else setAuthMsg("Account created. If email confirmation is on, check your inbox, then sign in.");
  }
  async function signOut() { await supabase.auth.signOut(); setNotes([]); }

  async function load() {
    const { data, error } = await supabase
      .from("notes")
      .select("*")
      .order("pinned", { ascending: false })
      .order("updated_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setNotes((data || []).map(mapNote));
      setError("");
    }
    setLoading(false);
  }
  useEffect(() => { if (user) load(); }, [user]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return notes.filter(n => !q || (n.title||"").toLowerCase().includes(q) || (n.content||"").toLowerCase().includes(q));
  }, [notes, search]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    setError("");

    const payload = {
      title: title.trim() || null,
      content,
      color,
      updated_at: new Date().toISOString(),
    };

    const { error } = editing
      ? await supabase.from("notes").update(payload).eq("id", editing.id)
      : await supabase.from("notes").insert(payload);

    setSaving(false);
    if (error) { setError(error.message); return; }
    setTitle(""); setContent(""); setColor("default"); setEditing(null);
    load();
  }

  async function remove(id:string){
    if(!confirm("Delete this note?")) return;
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) { setError(error.message); return; }
    load();
  }

  async function togglePin(n:Note){
    const { error } = await supabase
      .from("notes")
      .update({ pinned: !n.pinned, updated_at: new Date().toISOString() })
      .eq("id", n.id);
    if (error) { setError(error.message); return; }
    load();
  }

  function startEdit(n:Note){ setEditing(n); setTitle(n.title||""); setContent(n.content); setColor(n.color); window.scrollTo({top:0,behavior:"smooth"}); }

  if (authLoading) return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#312e81,transparent_55%)] px-4 py-8 grid place-items-center">
      <div className="text-center space-y-3"><OnlineIcon online={online} /><p className="text-zinc-400">Loading...</p></div>
    </main>
  );

  if (!user) return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#312e81,transparent_55%)] px-4 py-8 grid place-items-center">
      <form onSubmit={signIn} className="w-full max-w-sm rounded-3xl border border-zinc-800 bg-zinc-900/80 p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Notes</h1>
          <OnlineIcon online={online} />
        </div>
        <p className="text-zinc-400 text-sm">Sign in to continue</p>
        {authError && <div className="rounded-xl bg-rose-950 border border-rose-800 p-3 text-rose-200 text-sm">{authError}</div>}
        {authMsg && <div className="rounded-xl bg-emerald-950 border border-emerald-800 p-3 text-emerald-200 text-sm">{authMsg}</div>}
        <input value={email} onChange={e=>setEmail(e.target.value)} type="email" required placeholder="Email" className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 outline-none focus:border-violet-500" />
        <input value={password} onChange={e=>setPassword(e.target.value)} type="password" required placeholder="Password" className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 outline-none focus:border-violet-500" />
        <button className="w-full px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold">Sign In</button>
        <button type="button" onClick={signUp} className="w-full px-5 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 font-semibold">Create Account</button>
      </form>
    </main>
  );

  return (
    <main className="min-h-screen bg-[radial-gradient(ellipse_at_top,#312e81,transparent_55%)] px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-4xl font-bold">Notes</h1>
            <p className="text-zinc-400 mt-1">Saved to Supabase database</p>
          </div>
          <div className="flex items-center gap-3">
            <OnlineIcon online={online} />
            <span className="text-sm text-zinc-400 hidden sm:inline">{user.email}</span>
            <button onClick={signOut} className="px-3 py-2 rounded-xl bg-zinc-800 text-sm">Sign Out</button>
          </div>
        </div>

        <form onSubmit={save} className="mt-6 rounded-3xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-3">
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Title (optional)" className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 outline-none focus:border-violet-500" />
          <textarea value={content} onChange={e=>setContent(e.target.value)} placeholder="Write your note..." rows={5} className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-3 outline-none focus:border-violet-500" />
          <div className="flex flex-wrap items-center gap-2">
            {Object.keys(COLORS).map(c=>(
              <button type="button" key={c} onClick={()=>setColor(c)} className={`px-3 py-1.5 rounded-full border text-sm capitalize ${COLORS[c]} ${color===c?"ring-2 ring-white":""}`}>{c}</button>
            ))}
            <div className="ml-auto flex gap-2">
              {editing && <button type="button" onClick={()=>{setEditing(null);setTitle("");setContent("");}} className="px-4 py-2 rounded-xl bg-zinc-800">Cancel</button>}
              <button disabled={saving} className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 font-semibold disabled:opacity-50">{saving?"Saving...":editing?"Update Note":"Add Note"}</button>
            </div>
          </div>
        </form>

        <div className="mt-6 flex gap-2">
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search notes..." className="flex-1 rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-3 outline-none focus:border-violet-500" />
          <div className="flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 shrink-0">
            <button type="button" onClick={()=>setView("card")} title="Card view" className={`px-3 py-2 rounded-lg text-sm font-semibold ${view==="card"?"bg-violet-600 text-white":"text-zinc-400 hover:text-white"}`}>▦ Card</button>
            <button type="button" onClick={()=>setView("list")} title="List view" className={`px-3 py-2 rounded-lg text-sm font-semibold ${view==="list"?"bg-violet-600 text-white":"text-zinc-400 hover:text-white"}`}>☰ List</button>
          </div>
        </div>
        {error && <div className="mt-4 rounded-xl bg-rose-950 border border-rose-800 p-4 text-rose-200">{error}</div>}
        {loading ? <p className="mt-8 text-zinc-400">Loading...</p> : view === "card" ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map(n=>(
              <article key={n.id} className={`rounded-3xl border p-5 flex flex-col ${COLORS[n.color]||COLORS.default}`}>
                <div className="flex justify-between gap-2">
                  <h2 className="font-semibold break-words">{n.title || "Untitled"}</h2>
                  <button onClick={()=>togglePin(n)} title="Pin">{n.pinned?"📌":"📍"}</button>
                </div>
                <p className="mt-2 text-sm text-zinc-300 whitespace-pre-wrap break-words flex-1">{(n.content||"").slice(0,500)}</p>
                <p className="mt-4 text-xs text-zinc-500">{new Date(n.updatedAt).toLocaleString()}</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={()=>startEdit(n)} className="px-3 py-1.5 rounded-lg bg-white/10 text-sm">Edit</button>
                  <button onClick={()=>remove(n.id)} className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 text-sm">Delete</button>
                </div>
              </article>
            ))}
            {!filtered.length && <p className="text-zinc-500">No notes yet.</p>}
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {filtered.map(n=>(
              <article key={n.id} className={`rounded-2xl border px-5 py-4 flex flex-wrap sm:flex-nowrap items-start gap-3 ${COLORS[n.color]||COLORS.default}`}>
                <div className="flex-1 min-w-">
                  <h2 className="font-semibold break-words">{n.title || "Untitled"}</h2>
                  <p className="mt-1 text-sm text-zinc-300 whitespace-pre-wrap break-words line-clamp-2">{(n.content||"").slice(0,500)}</p>
                  <p className="mt-2 text-xs text-zinc-500">{new Date(n.updatedAt).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={()=>togglePin(n)} title="Pin">{n.pinned?"📌":"📍"}</button>
                  <button onClick={()=>startEdit(n)} className="px-3 py-1.5 rounded-lg bg-white/10 text-sm">Edit</button>
                  <button onClick={()=>remove(n.id)} className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 text-sm">Delete</button>
                </div>
              </article>
            ))}
            {!filtered.length && <p className="text-zinc-500">No notes yet.</p>}
          </div>
        )}
      </div>
    </main>
  );
}
