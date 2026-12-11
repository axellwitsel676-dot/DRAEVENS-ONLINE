import { ExternalLink, MessageSquare, Radio, UserCheck, Video } from 'lucide-react';
import { draevenConfig } from '../data/draevenConfig';
import { useSound } from '../audio/SoundContext';

function buildWaLink(number: string, text: string) {
  const cleaned = number.replace(/[^\d]/g, '');
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(text)}`;
}

export function KeepersSection({ id = 'contact' }: { id?: string }) {
  const { primary } = draevenConfig.contacts;
  const socials = draevenConfig.socials;
  const waNumber = primary.whatsappNumber ?? '62881036802811';
  const { playClick } = useSound();

  return (
    <section
      id={id}
      className="relative border-t border-[#BFC8C1]/12 bg-[#080B09] py-14 px-5 sm:px-8"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0D1310] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono tracking-[0.18em] text-[#2A7A53]">
                <UserCheck className="h-4 w-4" aria-hidden="true" />
                <span>THE KEEPERS · CONTACT PERSON RESMI</span>
              </div>

              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#E7ECE8]">
                {primary.name}{' '}
                {primary.faceClaim && (
                  <span className="font-sans text-sm font-normal tracking-wide text-[#BFC8C1]/80">
                    · Face Claim: {primary.faceClaim}
                  </span>
                )}
              </h2>

              <p className="text-sm leading-relaxed text-[#BFC8C1]/85 max-w-2xl">
                {primary.role} Hubungi langsung via WhatsApp untuk pertanyaan mengenai audisi
                Trainee, pendaftaran Staff / THE COVENANT, atau informasi agensi.
              </p>

              <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs font-mono text-[#BFC8C1]">
                <span>WHATSAPP: {primary.whatsappDisplay}</span>
                <span className="text-[#7E8982]" aria-hidden="true">
                  ·
                </span>
                <span>FACE CLAIM: {primary.faceClaim}</span>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3">
              <a
                href={buildWaLink(
                  waNumber,
                  "Halo Xevian, saya ingin bertanya mengenai pendaftaran Trainee di DRAEVEN'S ENTERTAINMENT."
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-xl border border-[#2A7A53] bg-[#1D563A] px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] transition-colors hover:bg-[#2A7A53] whitespace-nowrap"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                <span>HUBUNGI XEVIAN (WHATSAPP)</span>
              </a>

              <a
                href={buildWaLink(
                  waNumber,
                  "Halo Xevian, saya ingin bertanya mengenai pendaftaran Staff / THE COVENANT di DRAEVEN'S ENTERTAINMENT."
                )}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-xl border border-[#BFC8C1]/25 bg-[#080B09] px-5 py-3 text-xs font-medium tracking-[0.14em] text-[#E7ECE8] transition-colors hover:border-[#BFC8C1]/50 hover:bg-[#10251B]/50 whitespace-nowrap"
              >
                <MessageSquare className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
                <span>TANYA JALUR STAFF / COVENANT</span>
              </a>
            </div>
          </div>
        </div>

        {/* Official SNS & Community Channels */}
        <div className="rounded-2xl border border-[#BFC8C1]/15 bg-[#0B110E] p-6 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-5 border-b border-[#BFC8C1]/10">
            <div>
              <p className="text-xs font-mono tracking-[0.2em] text-[#2A7A53]">
                SNS &amp; KANAL RESMI
              </p>
              <h3 className="mt-1 font-serif text-2xl font-medium text-[#E7ECE8]">
                Media Sosial DRAEVEN’S ENTERTAINMENT
              </h3>
            </div>
            <p className="text-xs text-[#7E8982]">
              Ikuti pembaruan resmi rilisan RVN, audisi, dan proyek komunitas.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
            {socials.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => playClick()}
                className="group flex flex-col justify-between rounded-xl border border-[#BFC8C1]/15 bg-[#080B09] p-5 transition-colors hover:border-[#2A7A53]/80 hover:bg-[#0D1611]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono tracking-[0.16em] text-[#6EE7B7]">
                      {item.platform.toUpperCase()}
                    </span>
                    {item.id === 'whatsapp-channel' ? (
                      <Radio className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
                    ) : (
                      <Video className="h-4 w-4 text-[#2A7A53]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-2 font-serif text-xl font-medium text-[#E7ECE8] group-hover:text-[#6EE7B7] transition-colors">
                    {item.handle}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#BFC8C1]/75">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#BFC8C1]/10 flex items-center justify-between text-xs font-medium text-[#E7ECE8]">
                  <span>Buka {item.platform}</span>
                  <ExternalLink
                    className="h-3.5 w-3.5 text-[#7E8982] group-hover:text-[#6EE7B7] transition-colors"
                    aria-hidden="true"
                  />
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
