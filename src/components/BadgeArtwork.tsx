import type { BadgeId } from '../types';

interface BadgeArtworkProps {
  id: BadgeId;
  earned: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BadgeArtwork({ id, earned, size = 'md' }: BadgeArtworkProps) {
  const dim = size === 'sm' ? 44 : size === 'lg' ? 120 : 78;
  const filterClass = earned
    ? 'opacity-100 saturate-100'
    : 'opacity-40 grayscale contrast-75';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-200 ${filterClass}`}
      style={{ width: dim, height: dim }}
      aria-hidden="true"
    >
      {renderSvg(id, dim)}
    </div>
  );
}

function renderSvg(id: BadgeId, dim: number) {
  switch (id) {
    case 'first':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="44" fill="#14171C" stroke="#E5E7EB" strokeWidth="2.5" />
          <circle cx="48" cy="48" r="36" stroke="#FFE100" strokeWidth="2" strokeDasharray="4 4" />
          <path d="M48 19L55 37L74 37L59 49L65 67L48 56L31 67L37 49L22 37L41 37Z" fill="#FFE100" />
          <text x="48" y="54" textAnchor="middle" fill="#000000" fontSize="14" fontWeight="900" fontFamily="Archivo, sans-serif">
            01
          </text>
        </svg>
      );
    case 'sub75':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="6" y="16" width="84" height="64" rx="10" fill="#161920" stroke="#FFE100" strokeWidth="2.5" />
          <rect x="13" y="23" width="70" height="50" rx="5" stroke="#2D333F" strokeWidth="1.5" />
          <text x="48" y="51" textAnchor="middle" fill="#FFE100" fontSize="20" fontWeight="900" fontFamily="Archivo, sans-serif">
            SUB 75
          </text>
          <text x="48" y="67" textAnchor="middle" fill="#D1D5DB" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            UNDER 1:15:00
          </text>
        </svg>
      );
    case 'sub65':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <polygon points="48,6 88,26 88,70 48,90 8,70 8,26" fill="#FFE100" stroke="#F2F2EE" strokeWidth="2.5" />
          <polygon points="48,14 80,30 80,66 48,82 16,66 16,30" fill="#0F1115" />
          <text x="48" y="50" textAnchor="middle" fill="#F5C518" fontSize="18" fontWeight="900" fontFamily="Archivo, sans-serif">
            SUB 65
          </text>
          <text x="48" y="67" textAnchor="middle" fill="#F2F2EE" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            PRO STANDARD
          </text>
        </svg>
      );
    case 'sub60':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <polygon points="48,4 90,28 90,68 48,92 6,68 6,28" fill="#080808" stroke="#FFE100" strokeWidth="3.5" />
          <polygon points="48,13 81,32 81,64 48,83 15,64 15,32" fill="#FFE100" />
          <text x="48" y="50" textAnchor="middle" fill="#000000" fontSize="19" fontWeight="900" fontFamily="Archivo, sans-serif">
            SUB 60
          </text>
          <text x="48" y="66" textAnchor="middle" fill="#000000" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            LEGEND TIER
          </text>
        </svg>
      );
    case 'division':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="12" y="12" width="72" height="72" rx="14" transform="rotate(6 48 48)" fill="#E6E4DC" stroke="#16181C" strokeWidth="3" />
          <text x="48" y="52" textAnchor="middle" fill="#000000" fontSize="28" fontWeight="900" fontFamily="Archivo, sans-serif">
            2×
          </text>
          <text x="48" y="68" textAnchor="middle" fill="#3F444E" fontSize="8.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            DIVISIONS
          </text>
        </svg>
      );
    case 'duo':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="36" cy="48" r="27" fill="#181C22" stroke="#D1D5DB" strokeWidth="2.5" />
          <circle cx="60" cy="48" r="27" fill="#FFE100" fillOpacity="0.92" stroke="#F2F2EE" strokeWidth="2.5" />
          <text x="48" y="52" textAnchor="middle" fill="#000000" fontSize="18" fontWeight="900" fontFamily="Archivo, sans-serif">
            DUO
          </text>
          <text x="48" y="65" textAnchor="middle" fill="#000000" fontSize="7" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            DOUBLES
          </text>
        </svg>
      );
    case 'doubleDown':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="42" fill="#1A1E24" stroke="#CBD5E1" strokeWidth="2.5" />
          <circle cx="48" cy="48" r="34" stroke="#FFE100" strokeWidth="2" />
          <text x="48" y="50" textAnchor="middle" fill="#F2F2EE" fontSize="19" fontWeight="900" fontFamily="Archivo, sans-serif">
            2× DUO
          </text>
          <text x="48" y="67" textAnchor="middle" fill="#FFE100" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            REGULAR
          </text>
        </svg>
      );
    case 'city':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="42" fill="#F2F1EC" stroke="#181B20" strokeWidth="3.5" />
          <circle cx="48" cy="48" r="34" stroke="#B88904" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="48" y="34" textAnchor="middle" fill="#525864" fontSize="8" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            CITY TOUR
          </text>
          <text x="48" y="58" textAnchor="middle" fill="#000000" fontSize="24" fontWeight="900" fontFamily="Archivo, sans-serif">
            02
          </text>
          <text x="48" y="73" textAnchor="middle" fill="#B88904" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            HOST CITIES
          </text>
        </svg>
      );
    case 'cityHopper':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="8" y="16" width="80" height="64" rx="12" fill="#14181E" stroke="#CBD5E1" strokeWidth="2.5" />
          <line x1="16" y1="32" x2="80" y2="32" stroke="#FFE100" strokeWidth="1.5" />
          <text x="48" y="27" textAnchor="middle" fill="#FFE100" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            WORLD TOUR
          </text>
          <text x="48" y="57" textAnchor="middle" fill="#F2F2EE" fontSize="15" fontWeight="900" fontFamily="Archivo, sans-serif">
            03+ CITIES
          </text>
        </svg>
      );
    case 'streak':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="6" y="18" width="84" height="60" rx="10" fill="#121418" stroke="#FFE100" strokeWidth="2.5" />
          <rect x="18" y="34" width="14" height="20" rx="2" fill="#9CA3AF" />
          <rect x="41" y="28" width="14" height="26" rx="2" fill="#D1D5DB" />
          <rect x="64" y="22" width="14" height="32" rx="2" fill="#FFE100" />
          <text x="48" y="70" textAnchor="middle" fill="#F2F2EE" fontSize="8.5" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            3 RACE RUN
          </text>
        </svg>
      );
    case 'five':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="42" fill="#D6A15C" stroke="#F2F2EE" strokeWidth="2.5" />
          <circle cx="48" cy="48" r="33" fill="#16130F" />
          <text x="48" y="54" textAnchor="middle" fill="#FFE100" fontSize="28" fontWeight="900" fontFamily="Archivo, sans-serif">
            05
          </text>
          <text x="48" y="70" textAnchor="middle" fill="#F2F2EE" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            RACE CLUB
          </text>
        </svg>
      );
    case 'ten':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <path d="M48 6L86 20V52C86 72 68 85 48 92C28 85 10 72 10 52V20L48 6Z" fill="#12151B" stroke="#FFE100" strokeWidth="2.5" />
          <text x="48" y="55" textAnchor="middle" fill="#FFFFFF" fontSize="30" fontWeight="900" fontFamily="Archivo, sans-serif">
            10
          </text>
          <text x="48" y="73" textAnchor="middle" fill="#FFE100" fontSize="8" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            VETERAN
          </text>
        </svg>
      );
    case 'medalProof':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <path d="M32 10H46L52 34H38L32 10Z" fill="#FFE100" />
          <path d="M64 10H50L44 34H58L64 10Z" fill="#E5E7EB" />
          <circle cx="48" cy="56" r="28" fill="#141414" stroke="#EAB308" strokeWidth="3.5" />
          <circle cx="48" cy="56" r="20" stroke="#FFE100" strokeWidth="1.5" strokeDasharray="3 3" />
          <text x="48" y="61" textAnchor="middle" fill="#FFE100" fontSize="14" fontWeight="900" fontFamily="Archivo, sans-serif">
            MEDAL
          </text>
        </svg>
      );
    case 'certProof':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="14" y="10" width="68" height="76" rx="6" fill="#F5F5F3" stroke="#18181B" strokeWidth="3" />
          <line x1="26" y1="28" x2="70" y2="28" stroke="#18181B" strokeWidth="3" />
          <line x1="26" y1="40" x2="62" y2="40" stroke="#737373" strokeWidth="2" />
          <line x1="26" y1="50" x2="54" y2="50" stroke="#737373" strokeWidth="2" />
          <circle cx="62" cy="66" r="10" fill="#FFE100" stroke="#000000" strokeWidth="2" />
          <path d="M58 66L61 69L67 63" stroke="#000000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <text x="36" y="70" textAnchor="middle" fill="#000000" fontSize="9" fontWeight="900" fontFamily="JetBrains Mono, monospace">
            CERT
          </text>
        </svg>
      );
    case 'tripleProof':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <polygon points="48,8 88,48 48,88 8,48" fill="#111111" stroke="#FFE100" strokeWidth="2.5" />
          <text x="48" y="47" textAnchor="middle" fill="#FFFFFF" fontSize="18" fontWeight="900" fontFamily="Archivo, sans-serif">
            3× ID
          </text>
          <text x="48" y="61" textAnchor="middle" fill="#FFE100" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            PROOF PRO
          </text>
        </svg>
      );
    case 'hotStreak3':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="42" fill="#18120B" stroke="#F59E0B" strokeWidth="2.5" />
          <path
            d="M49 18C52 30 66 36 66 53C66 64 58 72 48 72C38 72 30 64 30 53C30 43 37 36 42 32C41 39 45 43 45 43C45 34 49 26 49 18Z"
            fill="#FFE100"
          />
          <text x="48" y="63" textAnchor="middle" fill="#000000" fontSize="15" fontWeight="900" fontFamily="Archivo, sans-serif">
            3D
          </text>
        </svg>
      );
    case 'weekWarrior':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="8" y="14" width="80" height="68" rx="10" fill="#121212" stroke="#FFE100" strokeWidth="3" />
          <rect x="16" y="24" width="64" height="12" rx="2" fill="#FFE100" />
          <text x="48" y="33" textAnchor="middle" fill="#000000" fontSize="7.5" fontWeight="900" fontFamily="JetBrains Mono, monospace">
            7 DAY STREAK
          </text>
          <text x="48" y="66" textAnchor="middle" fill="#FFFFFF" fontSize="28" fontWeight="900" fontFamily="Archivo, sans-serif">
            07
          </text>
        </svg>
      );
    case 'goalCrusher':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <circle cx="48" cy="48" r="42" fill="#0F1412" stroke="#34D399" strokeWidth="2.5" />
          <circle cx="48" cy="48" r="28" stroke="#34D399" strokeWidth="2" />
          <circle cx="48" cy="48" r="14" fill="#34D399" />
          <path d="M42 48L46 52L55 43" stroke="#000000" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'cardCreator':
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="8" y="22" width="80" height="52" rx="8" fill="#101010" stroke="#FFE100" strokeWidth="2.5" />
          <path
            d="M39 54L33 54C28.5 54 25 50.5 25 46C25 41.5 28.5 38 33 38L39 38M57 38L63 38C67.5 38 71 41.5 71 46C71 50.5 67.5 54 63 54L57 54M37 46H59"
            stroke="#FFE100"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <text x="48" y="67" textAnchor="middle" fill="#FFFFFF" fontSize="7.5" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            LINK LIVE
          </text>
        </svg>
      );
    case 'weekend':
    default:
      return (
        <svg width={dim} height={dim} viewBox="0 0 96 96" fill="none">
          <rect x="8" y="16" width="80" height="64" rx="10" fill="#F0EEE8" stroke="#22262E" strokeWidth="2.5" />
          <text x="48" y="48" textAnchor="middle" fill="#111317" fontSize="15" fontWeight="900" fontFamily="Archivo, sans-serif">
            WEEKEND
          </text>
          <text x="48" y="66" textAnchor="middle" fill="#B88904" fontSize="9" fontWeight="800" fontFamily="JetBrains Mono, monospace">
            SAT / SUN PROOF
          </text>
        </svg>
      );
  }
}
