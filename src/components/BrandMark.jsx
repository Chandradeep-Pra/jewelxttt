import { useId } from 'react';

// Shared with the canvas sign in the 3D showroom.
export const monogram = `
M62 20 C87 24 105 35 105 61 L105 163
C105 204 83 233 47 229 C22 227 12 204 26 187
C36 175 55 181 52 198 C46 189 33 195 35 206
C39 225 77 219 78 171 L78 60 C78 41 75 30 62 20 Z
M103 42 C143 20 208 29 208 76 C208 111 174 127 138 133
C169 153 177 224 236 212
C166 247 149 169 122 144 C115 138 110 136 103 136
L103 126 C155 120 182 104 182 73 C182 42 143 34 103 49 Z
M113 113 C104 74 135 60 168 49 C146 67 159 90 113 113 Z
M115 110 Q126 82 153 62 Q125 76 115 110 Z`;

export function BrandMark({ className }) {
  const id = useId();
  return (
    <svg viewBox="0 0 256 256" className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.85" y2="1">
          <stop stopColor="#966022" />
          <stop offset=".24" stopColor="#d69e38" />
          <stop offset=".38" stopColor="#f1cc72" />
          <stop offset=".58" stopColor="#a56a1b" />
          <stop offset=".82" stopColor="#e7b447" />
          <stop offset="1" stopColor="#87511a" />
        </linearGradient>
      </defs>
      <path d={monogram} fill={`url(#${id})`} fillRule="evenodd" />
    </svg>
  );
}
