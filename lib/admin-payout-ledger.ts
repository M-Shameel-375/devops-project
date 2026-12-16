// export type PaymentVerificationStatus =
//   | "pending"
//   | "verified"
//   | "rejected"
//   | "disputed";

// export type PayoutRequestStatus =
//   | "requested"
//   | "approved"
//   | "rejected"
//   | "paid";

// export interface CoursePaymentRecord {
//   paymentId: string;
//   payerId: string;
//   courseId: string;
//   amountPkr: number;
//   status: PaymentVerificationStatus;
//   verifiedByAdminId: string | null;
// }

// export interface InstructorPayoutRecord {
//   payoutId: string;
//   instructorId: string;
//   requestedAmountPkr: number;
//   availableBalancePkr: number;
//   status: PayoutRequestStatus;
// }

// export interface PayoutEligibilityResult {
//   payoutId: string;
//   instructorId: string;
//   approvedAmountPkr: number;
//   remainingBalancePkr: number;
//   canApprove: boolean;
//   reason: string;
// }

// export function evaluatePayoutRequest(
//   record: InstructorPayoutRecord
// ): PayoutEligibilityResult {
//   const requested = Math.max(0, record.requestedAmountPkr);
//   const balance = Math.max(0, record.availableBalancePkr);

//   if (requested <= 0) {
//     return {
//       payoutId: record.payoutId,
//       instructorId: record.instructorId,
//       approvedAmountPkr: 0,
//       remainingBalancePkr: balance,
//       canApprove: false,
//       reason: "Invalid payout amount",
//     };
//   }

//   if (requested > balance) {
//     return {
//       payoutId: record.payoutId,
//       instructorId: record.instructorId,
//       approvedAmountPkr: 0,
//       remainingBalancePkr: balance,
//       canApprove: false,
//       reason: "Insufficient instructor balance",
//     };
//   }

//   return {
//     payoutId: record.payoutId,
//     instructorId: record.instructorId,
//     approvedAmountPkr: requested,
//     remainingBalancePkr: balance - requested,
//     canApprove: true,
//     reason: "Eligible for payout approval",
//   };
// }

// export function calculatePlatformFeeShare_1(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_2(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_3(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_4(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_5(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_6(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_7(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_8(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_9(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_10(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_11(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_12(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_13(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_14(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_15(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_16(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_17(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_18(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_19(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_20(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_21(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_22(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_23(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_24(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_25(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_26(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_27(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_28(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_29(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_31(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_32(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_33(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_34(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_35(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_36(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_37(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_38(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_39(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_40(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_41(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_42(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_43(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_44(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_45(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_46(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_47(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_48(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_49(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_50(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_51(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_52(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_53(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_54(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_55(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_56(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_57(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_58(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_59(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_60(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_61(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_62(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_63(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_64(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_65(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_66(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_67(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_68(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_69(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_70(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_71(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_72(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_73(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_74(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_75(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_76(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_77(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_78(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_79(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_80(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_81(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_82(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_83(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_84(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_85(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_86(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_87(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_88(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_89(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_90(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_91(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_92(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_93(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_94(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_95(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_96(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_97(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_98(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_99(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_100(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_101(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_102(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_103(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_104(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_105(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_106(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_107(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_108(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_109(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_110(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_111(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_112(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_113(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_114(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_115(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_116(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_117(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_118(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_119(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_120(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_121(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_122(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_123(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_124(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_125(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_126(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_127(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_128(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_129(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_130(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_131(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_132(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_133(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_134(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_135(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_136(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_137(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_138(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_139(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_140(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }
// export type PaymentVerificationStatus =
//   | "pending"
//   | "verified"
//   | "rejected"
//   | "disputed";

// export type PayoutRequestStatus =
//   | "requested"
//   | "approved"
//   | "rejected"
//   | "paid";

// export interface CoursePaymentRecord {
//   paymentId: string;
//   payerId: string;
//   courseId: string;
//   amountPkr: number;
//   status: PaymentVerificationStatus;
//   verifiedByAdminId: string | null;
// }

// export interface InstructorPayoutRecord {
//   payoutId: string;
//   instructorId: string;
//   requestedAmountPkr: number;
//   availableBalancePkr: number;
//   status: PayoutRequestStatus;
// }

// export interface PayoutEligibilityResult {
//   payoutId: string;
//   instructorId: string;
//   approvedAmountPkr: number;
//   remainingBalancePkr: number;
//   canApprove: boolean;
//   reason: string;
// }

// export function evaluatePayoutRequest(
//   record: InstructorPayoutRecord
// ): PayoutEligibilityResult {
//   const requested = Math.max(0, record.requestedAmountPkr);
//   const balance = Math.max(0, record.availableBalancePkr);

//   if (requested <= 0) {
//     return {
//       payoutId: record.payoutId,
//       instructorId: record.instructorId,
//       approvedAmountPkr: 0,
//       remainingBalancePkr: balance,
//       canApprove: false,
//       reason: "Invalid payout amount",
//     };
//   }

//   if (requested > balance) {
//     return {
//       payoutId: record.payoutId,
//       instructorId: record.instructorId,
//       approvedAmountPkr: 0,
//       remainingBalancePkr: balance,
//       canApprove: false,
//       reason: "Insufficient instructor balance",
//     };
//   }

//   return {
//     payoutId: record.payoutId,
//     instructorId: record.instructorId,
//     approvedAmountPkr: requested,
//     remainingBalancePkr: balance - requested,
//     canApprove: true,
//     reason: "Eligible for payout approval",
//   };
// }

// export function calculatePlatformFeeShare_1(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_2(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_3(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_4(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_5(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_6(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_7(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_8(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_9(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_10(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_11(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_12(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_13(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_14(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_15(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_16(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_17(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_18(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_19(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_20(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_21(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_22(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_23(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_24(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_25(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_26(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_27(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_28(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_29(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_31(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_32(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_33(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_34(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_35(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_36(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_37(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_38(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_39(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_40(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_41(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_42(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_43(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_44(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_45(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_46(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_47(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_48(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_49(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_50(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_51(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_52(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_53(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_54(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_55(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_56(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_57(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_58(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_59(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_60(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_61(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_62(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_63(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_64(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_65(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_66(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_67(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_68(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_69(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_70(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_71(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_72(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_73(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_74(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_75(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_76(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_77(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_78(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_79(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_80(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_81(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_82(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_83(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_84(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_85(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_86(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_87(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_88(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_89(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_90(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_91(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_92(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_93(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_94(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_95(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_96(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_97(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_98(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_99(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_100(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_101(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_102(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_103(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_104(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_105(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_106(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_107(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_108(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_109(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_110(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_111(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_112(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_113(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_114(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_115(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_116(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_117(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_118(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_119(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_120(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_121(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_122(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_123(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_124(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_125(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_126(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_127(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_128(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_129(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_130(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_131(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_132(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_133(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_134(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_135(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_136(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_137(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_138(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_139(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }

// export function calculatePlatformFeeShare_140(
//   grossAmountPkr: number,
//   feePercent: number
// ): number {
//   const safeAmount = Math.max(0, grossAmountPkr);
//   const safeRate = Math.max(0, Math.min(100, feePercent));
//   return Math.round((safeAmount * safeRate) / 100);
// }
