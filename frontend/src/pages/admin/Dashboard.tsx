import { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../../api/client";
import type { Guest, HotelReservation, Wish } from "../../types";

function StatTile({
  label,
  value,
  onClick,
  active,
}: {
  label: string;
  value: string | number;
  onClick?: () => void;
  active?: boolean;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`rounded-xl border p-5 text-left transition-colors ${
        active ? "border-sage bg-sage/10" : "border-sage/15 bg-white/60"
      } ${onClick ? "cursor-pointer hover:border-sage/40" : ""}`}
    >
      <p className="font-mono text-3xl text-sage">{value}</p>
      <p className="mt-1 text-sm text-ink/60">{label}</p>
    </Tag>
  );
}

type FilterKey = "garden" | "engagement" | "pending";

const FILTER_TITLES: Record<FilterKey, string> = {
  garden: "Attending the Garden Wedding",
  engagement: "Attending the Engagement",
  pending: "Awaiting response",
};

export function AdminDashboard() {
  const [guests, setGuests] = useState<Guest[] | null>(null);
  const [wishes, setWishes] = useState<Wish[] | null>(null);
  const [reservations, setReservations] = useState<HotelReservation[] | null>(null);
  const [filter, setFilter] = useState<FilterKey | null>(null);

  useEffect(() => {
    apiRequest<Guest[]>("/guests", { admin: true }).then(setGuests);
    apiRequest<Wish[]>("/wishes/all", { admin: true }).then(setWishes);
    apiRequest<HotelReservation[]>("/hotel-reservations", { admin: true }).then(setReservations);
  }, []);

  const attending = guests?.filter((g) => g.rsvpStatus === "attending").length ?? 0;
  const declined = guests?.filter((g) => g.rsvpStatus === "declined").length ?? 0;
  const confirmedReservations = reservations?.filter((r) => r.status === "confirmed").length ?? 0;

  const gardenGuests = useMemo(() => guests?.filter((g) => g.attendingCeremony) ?? [], [guests]);
  const engagementGuests = useMemo(() => guests?.filter((g) => g.attendingReception) ?? [], [guests]);
  const pendingGuests = useMemo(() => guests?.filter((g) => g.rsvpStatus === "pending") ?? [], [guests]);

  const listForFilter =
    filter === "garden" ? gardenGuests : filter === "engagement" ? engagementGuests : filter === "pending" ? pendingGuests : [];

  function toggleFilter(key: FilterKey) {
    setFilter((prev) => (prev === key ? null : key));
  }

  async function removeFromEvent(guest: Guest, field: "attendingCeremony" | "attendingReception") {
    const attendingCeremony = field === "attendingCeremony" ? false : guest.attendingCeremony;
    const attendingReception = field === "attendingReception" ? false : guest.attendingReception;
    const rsvpStatus = attendingCeremony || attendingReception ? "attending" : "declined";
    setGuests((prev) =>
      prev?.map((g) => (g._id === guest._id ? { ...g, attendingCeremony, attendingReception, rsvpStatus } : g)) ?? null
    );
    await apiRequest(`/guests/${guest._id}`, {
      method: "PATCH",
      admin: true,
      body: { attendingCeremony, attendingReception, rsvpStatus },
    });
  }

  return (
    <div>
      <h1 className="text-2xl">Dashboard</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatTile label="Guests invited" value={guests?.length ?? "…"} />
        <StatTile label="Attending" value={attending} />
        <StatTile label="Declined" value={declined} />
        <StatTile
          label="Garden Wedding"
          value={gardenGuests.length}
          onClick={() => toggleFilter("garden")}
          active={filter === "garden"}
        />
        <StatTile
          label="Engagement"
          value={engagementGuests.length}
          onClick={() => toggleFilter("engagement")}
          active={filter === "engagement"}
        />
        <StatTile
          label="Awaiting response"
          value={pendingGuests.length}
          onClick={() => toggleFilter("pending")}
          active={filter === "pending"}
        />
        <StatTile label="Wishes left" value={wishes?.length ?? "…"} />
        <StatTile label="Hotel reservations" value={reservations?.length ?? "…"} />
        <StatTile label="Reservations confirmed" value={confirmedReservations} />
      </div>

      {filter && (
        <div className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-sm text-terracotta">
              {FILTER_TITLES[filter]} ({listForFilter.length})
            </h2>
            <button onClick={() => setFilter(null)} className="font-mono text-xs text-ink/40 underline">
              Close
            </button>
          </div>
          <div className="mt-3 space-y-2">
            {listForFilter.map((guest) => (
              <div
                key={guest._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sage/15 bg-white/60 p-3"
              >
                <div>
                  <p className="font-medium">{guest.name}</p>
                  <p className="font-mono text-xs text-ink/50">{guest.phone}</p>
                </div>
                {filter === "garden" && (
                  <button
                    onClick={() => removeFromEvent(guest, "attendingCeremony")}
                    className="rounded-md border border-red-300 px-3 py-1.5 font-mono text-xs text-red-600 hover:bg-red-50"
                  >
                    Remove from Garden Wedding
                  </button>
                )}
                {filter === "engagement" && (
                  <button
                    onClick={() => removeFromEvent(guest, "attendingReception")}
                    className="rounded-md border border-red-300 px-3 py-1.5 font-mono text-xs text-red-600 hover:bg-red-50"
                  >
                    Remove from Engagement
                  </button>
                )}
              </div>
            ))}
            {listForFilter.length === 0 && <p className="text-sm text-ink/40">Nobody here yet.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
