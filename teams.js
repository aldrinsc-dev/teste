/* NBL — cadastro das 16 franquias.
   Para trocar um escudo, substitua o arquivo em /logos mantendo o nome.
   c1 = cor principal do bloco no placar | c2 = cor de apoio (detalhes). */
const NBL_TEAMS = [
  { id: 'knicks',       day: 'Monday',    nick: 'Knicks',       code: 'KNI', c1: '#1c5fb0', c2: '#f26a1b', logo: 'logos/knicks.jpg' },
  { id: 'lakers',       day: 'Saturday',  nick: 'Lakers',       code: 'LAK', c1: '#552583', c2: '#f0a830', logo: 'logos/lakers.jpg' },
  { id: 'spurs',        day: 'Sunday',    nick: 'Spurs',        code: 'SPU', c1: '#3b3f45', c2: '#c4cacf', logo: 'logos/spurs.jpg' },
  { id: 'heat',         day: 'Tuesday',   nick: 'Heat',         code: 'HEA', c1: '#9b0f2e', c2: '#ffffff', logo: 'logos/heat.jpg' },
  { id: 'raptors',      day: 'Wednesday', nick: 'Raptors',      code: 'RAP', c1: '#c8102e', c2: '#111111', logo: 'logos/raptors.jpg' },
  { id: 'cavaliers',    day: 'Thursday',  nick: 'Cavaliers',    code: 'CAV', c1: '#6d1a36', c2: '#e3a52c', logo: 'logos/cavaliers.jpg' },
  { id: 'sixers',       day: 'Friday',    nick: '76ers',        code: 'SIX', c1: '#0a5fae', c2: '#d62a3a', logo: 'logos/sixers.jpg' },
  { id: 'nuggets',      day: 'August',    nick: 'Nuggets',      code: 'NUG', c1: '#0e2a52', c2: '#f2b632', logo: 'logos/nuggets.jpg' },
  { id: 'thunder',      day: 'Thursday',  nick: 'Thunder',      code: 'THU', c1: '#4a2a8a', c2: '#9b6cf0', logo: 'logos/thunder.jpg' },
  { id: 'celtics',      day: 'Wednesday', nick: 'Celtics',      code: 'CEL', c1: '#0a7a3d', c2: '#ffffff', logo: 'logos/celtics.jpg' },
  { id: 'warriors',     day: 'Saturday',  nick: 'Warriors',     code: 'WAR', c1: '#1a428a', c2: '#f0a830', logo: 'logos/warriors.jpg' },
  { id: 'mariners',     day: 'Friday',    nick: 'Mariners',     code: 'MAR', c1: '#0d3566', c2: '#ffffff', logo: 'logos/mariners.jpg' },
  { id: 'suns',         day: 'Sunday',    nick: 'Suns',         code: 'SUN', c1: '#e0601c', c2: '#f0a830', logo: 'logos/suns.jpg' },
  { id: 'liberty',      day: 'Aldrin',    nick: 'Liberty',      code: 'LIB', c1: '#b5122b', c2: '#111111', logo: 'logos/liberty.jpg' },
  { id: 'bulls',        day: 'Tuesday',   nick: 'Bulls',        code: 'BUL', c1: '#c4161c', c2: '#111111', logo: 'logos/bulls.jpg' },
  { id: 'timberwolves', day: 'Sunday',    nick: 'Timberwolves', code: 'TIM', c1: '#1d4f91', c2: '#7fb2f0', logo: 'logos/timberwolves.jpg' },
];
const NBL_LEAGUE = { name: 'NBL', full: 'National Basketball League', logo: 'logos/nbl_badge.png' };
