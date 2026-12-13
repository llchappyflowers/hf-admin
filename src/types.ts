export type UserRole = 'admin' | 'household' | 'worker' | 'hr' | 'accountant' | 'relationship_manager';
export type WorkerAvailability = 'available' | 'on-leave' | 'busy';

export interface UserProfile {
  secondPhone?: string;
  uid: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: UserRole;
  photoURL?: string;
  availability?: WorkerAvailability;
  averageRating?: number;
  ratingCount?: number;
  birthDate?: string;
  createdAt: string;
  teamId?: string | null;
  teamName?: string;
}

export type UserDirectoryEntry = Pick<UserProfile, 'uid' | 'name' | 'role' | 'photoURL' | 'availability' | 'averageRating' | 'ratingCount'>
  & Partial<Pick<UserProfile, 'email'>>;

export interface Rating {
  id: string;
  workerId: string;
  householdId: string;
  workerName: string;
  householdName: string;
  score: number;
  comment: string;
  month: number;
  year: number;
  createdAt: string;
}

export interface Assignment {
  id: string;
  workerId: string;
  householdId: string;
  workerName: string;
  householdName: string;
  createdAt: string;
  endedAt?: string | null;
}

export interface Conversation {
  id: string;
  participants: string[];
  participantNames: { [uid: string]: string };
  lastMessage?: string;
  updatedAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  description?: string;
  englishName?: string;
  englishDescription?: string;
  slug: string;
  parentCategoryId?: string;
  imageUrl?: string;
  isExtended?: boolean;
  customFields?: CategoryCustomField[];
  createdAt: string;
}

export interface CategoryCustomField {
  id: string;
  name: string;
  type: 'text' | 'number' | 'date' | 'textarea' | 'url' | 'boolean';
}

export interface ArticleTag {
  id: string;
  name: string;
  englishName: string;
  createdAt: string;
}

export interface Article {
  id: string;
  title: string;
  subtitle?: string;
  content: string;
  englishTitle?: string;
  englishSubtitle?: string;
  englishContent?: string;
  categoryId: string;
  tagIds?: string[];
  authorId: string;
  thumbnailUrl?: string;
  videoEmbed?: string;
  isFeatured?: boolean;
  customFields?: Array<{ id: string; name: string; type: CategoryCustomField['type']; value: string | number | boolean | null }>;
  published: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Page {
  id: number;
  title: string;
  subtitle?: string;
  slug: string;
  imageUrl?: string;
  content: string;
  titleEn?: string;
  subtitleEn?: string;
  contentEn?: string;
  customField?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  id: string;
  articleId: string;
  name: string;
  nameEn?: string;
  fileUrl: string;
  createdAt: string;
}

export interface Order {
  id: string;
  lastName?: string;
  firstName?: string;
  register?: string;
  familyCount?: number;
  phone?: string;
  job?: string;
  address?: string;
  childrenAge?: string;
  houseSize?: string;
  beforeAbout?: string;
  ezegteiIs?: string;
  religion?: string;
  homeWorkIs?: string;
  cookIs?: string;
  requires?: string;
  aboutFamily?: string;
  email?: string;
  secondPhone?: string;
  typeIs?: string;
  getInfo?: string;
  createdAt?: string;
  updatedAt?: string;
  status?: string;
  birthDate?: string;
  contractStartDate?: string;
  contractEndDate?: string;
}

export interface ContractPayment {
  id: string;
  startDate: string;
  endDate: string;
  contractFee: number;
  depositAmount: number;
  totalAmount: number;
  status: 'pending' | 'paid' | 'not_required' | 'cancelled';
  paidAt: string | null;
  paidMethod: 'qpay' | 'bank' | null;
  qpayInvoiceId: string | null;
  qpayCancelledAt: string | null;
  qpayTransactions: { id: string; amount: number }[];
  qpayPaidAt: string | null;
  bankConfirmedAt: string | null;
  bankConfirmedBy: string | null;
  bankConfirmedByName: string | null;
  bankReference: string | null;
  bankMemo: string;
  needsReview: boolean;
  deliveryStatus: 'pending' | 'sent' | 'failed' | 'not_required';
  deliveryError: string | null;
  closedAt: string | null;
  collectAfterClose: boolean;
}

export type MenuModelType = 'page' | 'category' | 'article' | 'link';

export interface Menu {
  id: number;
  model: MenuModelType;
  modelId: string | null;
  name: string;
  nameEn?: string;
  isMain: boolean;
  isParent: boolean;
  parentId: number | null;
  order: number;
  url?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Staff {
  id: string;
  last_name?: string | null;
  first_name?: string | null;
  ovog?: string | null;
  email?: string | null;
  phone?: string | null;
  choseWork?: string | null;
  choseWorkCondition?: string | null;
  howLong?: string | null;
  applicationDate?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  status?: string | null;
  join_user_id?: string | null;
}
