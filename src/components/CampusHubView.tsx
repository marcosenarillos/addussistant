import { useMemo, useState } from 'react';
import { Building2, ExternalLink, MapPin, Search } from 'lucide-react';
import { ADDU_PORTAL_LINKS, JACINTO_BUILDINGS } from '../data/jacintoDirectory';
import { parseJacintoRoomCode } from '../lib/suiteEngine';

const QUICK_ROOM_SAMPLES = ['F213', 'J301', 'C207', 'D500', 'B102', 'T201'];

export function CampusHubView() {
  const [roomInput, setRoomInput] = useState('F213');

  const decoded = useMemo(() => parseJacintoRoomCode(roomInput), [roomInput]);

  const portalGroups = useMemo(() => {
    const categories = [
      'Academics & Enrollment',
      'Curriculum & Advising',
      'Library & Research',
    ] as const;
    return categories.map((cat) => ({
      category: cat,
      links: ADDU_PORTAL_LINKS.filter((l) => l.category === cat),
    }));
  }, []);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
          Ateneo de Davao University · Jacinto (College) Campus Only
        </p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Jacinto Room Decoder &amp; Official Portals
        </h1>
        <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
          Decode SIS classroom codes on the Jacinto College campus by building hall and floor level, and jump straight to verified AdDU student portals.
        </p>
      </div>

      {/* Interactive Room Decoder */}
      <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
              Jacinto Campus Room Code Decoder
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 mt-0.5">
              Format: Building Prefix + Floor Digit + Room Number (e.g., F213 = Finster Hall, 2nd Floor, Room 213).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-[#475569] dark:text-slate-400">Try:</span>
            {QUICK_ROOM_SAMPLES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setRoomInput(sample)}
                className={`px-2.5 py-1 font-mono rounded-md border transition-colors ${
                  roomInput.trim().toUpperCase() === sample
                    ? 'bg-[#0A2240] dark:bg-blue-600 text-white border-[#0A2240] dark:border-blue-600'
                    : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0A2240] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:border-[#0A2240]/40'
                }`}
              >
                {sample}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center">
            <label
              htmlFor="jacinto-room-input"
              className="block text-xs font-medium text-[#475569] dark:text-slate-400 mb-1.5"
            >
              Enter SIS Room Code
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#475569] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="jacinto-room-input"
                type="text"
                value={roomInput}
                onChange={(e) => setRoomInput(e.target.value)}
                placeholder="e.g. F213, J301, C207, D500"
                className="w-full pl-10 pr-4 py-3 text-base font-mono font-semibold bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/60 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>
          </div>

          <div className="lg:col-span-7 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 flex flex-col justify-between gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin
                  className={`w-4 h-4 shrink-0 ${
                    decoded.recognized
                      ? 'text-[#059669] dark:text-emerald-400'
                      : 'text-[#475569] dark:text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-base font-bold text-[#0A2240] dark:text-slate-100">
                  {decoded.building ? decoded.building.name : 'Unrecognized Hall Prefix'}
                </span>
              </div>
              {decoded.normalized && (
                <span className="font-mono text-xs font-semibold text-[#003380] dark:text-blue-400">
                  {decoded.normalized} · Jacinto Campus
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3">
                <div className="text-[#475569] dark:text-slate-400">Building Prefix</div>
                <div className="mt-0.5 font-mono font-semibold text-[#0A2240] dark:text-slate-100">
                  {decoded.building ? decoded.building.prefix : '—'}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3">
                <div className="text-[#475569] dark:text-slate-400">Floor Level</div>
                <div className="mt-0.5 font-semibold text-[#0A2240] dark:text-slate-100">
                  {decoded.floorLabel}
                </div>
              </div>
              <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3">
                <div className="text-[#475569] dark:text-slate-400">Room No.</div>
                <div className="mt-0.5 font-mono font-semibold text-[#0A2240] dark:text-slate-100">
                  {decoded.roomNumber ?? '—'}
                </div>
              </div>
            </div>

            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              {decoded.building ? decoded.building.notes : decoded.hint}
            </p>
          </div>
        </div>
      </section>

      {/* Jacinto Building Directory */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-[#0A2240] dark:text-slate-100">
            Jacinto Campus Building Directory
          </h2>
          <span className="text-xs text-[#475569] dark:text-slate-400">
            {JACINTO_BUILDINGS.length} College Campus Halls
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {JACINTO_BUILDINGS.map((b) => (
            <div
              key={b.prefix}
              className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                      {b.category}
                    </div>
                    <h3 className="text-base font-bold text-[#0A2240] dark:text-slate-100">
                      {b.name}
                    </h3>
                  </div>
                  <span className="w-9 h-9 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 font-mono text-sm font-bold text-[#0A2240] dark:text-blue-400 flex items-center justify-center shrink-0">
                    {b.prefix}
                  </span>
                </div>

                <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                  {b.notes}
                </p>
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#475569] dark:text-slate-400">{b.typicalFloors}</span>
                <div className="flex items-center gap-1 font-mono">
                  {b.examples.slice(0, 2).map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setRoomInput(ex)}
                      className="px-1.5 py-0.5 rounded bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 text-[#0A2240] dark:text-slate-200 hover:border-[#003380]"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official AdDU Portals */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#003380] dark:text-blue-400" aria-hidden="true" />
          <h2 className="text-lg font-bold text-[#0A2240] dark:text-slate-100">
            Official AdDU Student Portals
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
          {portalGroups.map((group) => (
            <div
              key={group.category}
              className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 space-y-3"
            >
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
                {group.category}
              </h3>
              <div className="space-y-2.5">
                {group.links.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block p-3.5 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-[#003380] dark:hover:border-blue-500 transition-colors group"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#0A2240] dark:text-slate-100 group-hover:text-[#003380] dark:group-hover:text-blue-400">
                        {link.name}
                      </span>
                      <ExternalLink
                        className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0"
                        aria-hidden="true"
                      />
                    </div>
                    <p className="mt-1 text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                      {link.description}
                    </p>
                    <div className="mt-1.5 font-mono text-[11px] text-[#003380] dark:text-blue-400 truncate">
                      {link.url.replace(/^https?:\/\//, '')}
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
