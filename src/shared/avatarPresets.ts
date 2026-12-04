import type {
  AccessoryId,
  AvatarConfig,
  BeardStyleId,
  ExpressionId,
  HairStyleId,
  OutfitStyleId,
} from './quizTypes';

export const SKIN_TONES: Array<{ id: string; label: string; color: string }> = [
  { id: 'porcelain', label: 'Sáng hồng', color: '#FDE2D2' },
  { id: 'peach', label: 'Da sáng', color: '#F7C9AA' },
  { id: 'golden', label: 'Vàng ấm', color: '#E8B184' },
  { id: 'olive', label: 'Nâu mật', color: '#C68B59' },
  { id: 'caramel', label: 'Nâu đồng', color: '#9C623E' },
  { id: 'espresso', label: 'Nâu đậm', color: '#683E26' },
  { id: 'sky', label: 'Xanh hoạt hình', color: '#93C5FD' },
  { id: 'mint', label: 'Bạc hà', color: '#86EFAC' },
];

export const HAIR_COLORS: Array<{ label: string; color: string }> = [
  { label: 'Đen tuyền', color: '#1F2937' },
  { label: 'Nâu hạt dẻ', color: '#5C3A21' },
  { label: 'Vàng rơm', color: '#D99B26' },
  { label: 'Đỏ cam', color: '#C2410C' },
  { label: 'Bạc ánh kim', color: '#94A3B8' },
  { label: 'Xanh dương', color: '#2563EB' },
  { label: 'Hồng san hô', color: '#DB2777' },
  { label: 'Xanh ngọc', color: '#059669' },
];

export const HAIR_STYLES: Array<{ id: HairStyleId; label: string }> = [
  { id: 'spiky', label: 'Tóc dựng' },
  { id: 'sidepart', label: 'Rẽ ngôi' },
  { id: 'messy', label: 'Tóc xoăn nhẹ' },
  { id: 'bob', label: 'Tóc ngắn Bob' },
  { id: 'longwavy', label: 'Tóc dài bồng' },
  { id: 'ponytail', label: 'Đuôi ngựa' },
  { id: 'twinbuns', label: 'Búi hai bên' },
  { id: 'afro', label: 'Tóc xù Afro' },
  { id: 'mohawk', label: 'Mohawk cá tính' },
  { id: 'bald', label: 'Trọc bóng' },
];

export const BEARD_STYLES: Array<{ id: BeardStyleId; label: string }> = [
  { id: 'none', label: 'Không râu' },
  { id: 'stubble', label: 'Râu lún phún' },
  { id: 'mustache', label: 'Ria mép' },
  { id: 'goatee', label: 'Râu dê' },
  { id: 'full', label: 'Quai nón' },
  { id: 'bushy', label: 'Râu rậm' },
];

export const OUTFIT_STYLES: Array<{ id: OutfitStyleId; label: string }> = [
  { id: 'tshirt', label: 'Áo thun' },
  { id: 'hoodie', label: 'Áo Hoodie' },
  { id: 'suit', label: 'Vest lịch lãm' },
  { id: 'aodai', label: 'Cổ tàu truyền thống' },
  { id: 'bomber', label: 'Khoác Bomber' },
  { id: 'sailor', label: 'Thủy thủ' },
  { id: 'knight', label: 'Giáp hiệp sĩ' },
  { id: 'astronaut', label: 'Phi hành gia' },
];

export const OUTFIT_COLORS: Array<{ label: string; color: string }> = [
  { label: 'Xanh dương', color: '#2563EB' },
  { label: 'Cam san hô', color: '#EA580C' },
  { label: 'Ngọc lục bảo', color: '#059669' },
  { label: 'Đỏ đô', color: '#DC2626' },
  { label: 'Tím chàm', color: '#4F46E5' },
  { label: 'Than chì', color: '#334155' },
  { label: 'Vàng mù tạt', color: '#CA8A04' },
];

export const ACCESSORIES: Array<{ id: AccessoryId; label: string }> = [
  { id: 'none', label: 'Không có' },
  { id: 'round_glasses', label: 'Kính tròn' },
  { id: 'sunglasses', label: 'Kính râm' },
  { id: 'cap', label: 'Nón lưỡi trai' },
  { id: 'crown', label: 'Vương miện' },
  { id: 'headphones', label: 'Tai nghe' },
  { id: 'bowtie', label: 'Nơ cổ' },
  { id: 'headband', label: 'Băng đô' },
];

export const EXPRESSIONS: Array<{ id: ExpressionId; label: string }> = [
  { id: 'smile', label: 'Cười tươi' },
  { id: 'excited', label: 'Hào hứng' },
  { id: 'wink', label: 'Nháy mắt' },
  { id: 'cool', label: 'Điềm tĩnh' },
  { id: 'calm', label: 'Mỉm cười' },
];

export const AVATAR_BACKGROUNDS: string[] = [
  '#DBEAFE',
  '#FCE7F3',
  '#DCFCE7',
  '#FEF3C7',
  '#E0E7FF',
  '#FFEDD5',
];

export function createRandomAvatar(): AvatarConfig {
  const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  return {
    skinTone: pick(SKIN_TONES).color,
    hairStyle: pick(HAIR_STYLES).id,
    hairColor: pick(HAIR_COLORS).color,
    beardStyle: Math.random() < 0.6 ? 'none' : pick(BEARD_STYLES).id,
    outfitStyle: pick(OUTFIT_STYLES).id,
    outfitColor: pick(OUTFIT_COLORS).color,
    accessory: Math.random() < 0.3 ? 'none' : pick(ACCESSORIES).id,
    expression: pick(EXPRESSIONS).id,
    bgColor: pick(AVATAR_BACKGROUNDS),
  };
}
