import { LightningElement, api } from 'lwc';
import getOrderLineEligibility from '@salesforce/apex/ReturnEligibilityController.getOrderLineEligibility';
import getReturnApprovalStatuses from '@salesforce/apex/ReturnEligibilityController.getReturnApprovalStatuses';
import title from '@salesforce/label/c.Return_Eligibility_Title';
import loading from '@salesforce/label/c.Return_Eligibility_Loading';
import noOrder from '@salesforce/label/c.Return_Eligibility_No_Order';
import noLines from '@salesforce/label/c.Return_Eligibility_No_Lines';
import product from '@salesforce/label/c.Return_Eligibility_Product';
import quantity from '@salesforce/label/c.Return_Eligibility_Quantity';
import shipDate from '@salesforce/label/c.Return_Eligibility_Ship_Date';
import status from '@salesforce/label/c.Return_Eligibility_Status';
import reason from '@salesforce/label/c.Return_Eligibility_Reason';
import eligible from '@salesforce/label/c.Return_Eligibility_Eligible';
import notReturnable from '@salesforce/label/c.Return_Eligibility_Not_Returnable';
import warranty from '@salesforce/label/c.Return_Eligibility_Warranty';
import outsideWindow from '@salesforce/label/c.Return_Eligibility_Outside_Window';
import review from '@salesforce/label/c.Return_Eligibility_Review';
import eligibleReason from '@salesforce/label/c.Return_Eligibility_Reason_Eligible';
import notReturnableReason from '@salesforce/label/c.Return_Eligibility_Reason_Not_Returnable';
import warrantyReason from '@salesforce/label/c.Return_Eligibility_Reason_Warranty';
import expiredReason from '@salesforce/label/c.Return_Eligibility_Reason_Expired';
import reviewReason from '@salesforce/label/c.Return_Eligibility_Reason_Review';
import readError from '@salesforce/label/c.Return_Eligibility_Read_Error';
import approvalTitle from '@salesforce/label/c.Return_Approval_Title';
import returnNumber from '@salesforce/label/c.Return_Approval_Number';
import approvalStatus from '@salesforce/label/c.Return_Approval_Status_Label';
import approvalPending from '@salesforce/label/c.Return_Approval_Pending';
import approvalApproved from '@salesforce/label/c.Return_Approval_Approved';
import approvalRejected from '@salesforce/label/c.Return_Approval_Rejected';
import approvalStatusReadError from '@salesforce/label/c.Return_Approval_Status_Read_Error';

export default class ReturnEligibilityViewer extends LightningElement {
    isLoading = false;
    isEmpty = false;
    errorMessage;
    approvalStatusError;
    displayLines = [];
    displayApprovals = [];

    labels = {
        title, loading, noOrder, noLines, product, quantity, shipDate, status, reason,
        approvalTitle, returnNumber, approvalStatus
    };

    connectedCallback() {
        this.loadLines();
    }

    _lastOrderSummaryId;

    @api
    get orderSummaryId() {
        return this._orderSummaryId;
    }

    set orderSummaryId(value) {
        this._orderSummaryId = value;
        if (this.isConnected && value && value !== this._lastOrderSummaryId) {
            this.loadLines();
        }
    }

    get hasLines() {
        return this.displayLines.length > 0;
    }

    get hasApprovalStatuses() {
        return this.displayApprovals.length > 0;
    }

    get isMissingOrder() {
        return !this.isLoading && !this.errorMessage && !this.orderSummaryId;
    }

    loadLines() {
        const requestOrderSummaryId = this.orderSummaryId;
        if (!requestOrderSummaryId) {
            this.displayLines = [];
            this.displayApprovals = [];
            this.errorMessage = undefined;
            this.approvalStatusError = undefined;
            this.isEmpty = false;
            this.isLoading = false;
            return;
        }
        if (this._lastOrderSummaryId === requestOrderSummaryId && this.isLoading) {
            return;
        }

        this._lastOrderSummaryId = requestOrderSummaryId;
        this.isLoading = true;
        this.errorMessage = undefined;
        this.approvalStatusError = undefined;
        this.isEmpty = false;

        const eligibilityRequest = getOrderLineEligibility({ orderSummaryId: requestOrderSummaryId })
            .then((rows) => {
                if (requestOrderSummaryId !== this.orderSummaryId) {
                    return;
                }
                this.displayLines = (rows || []).map((row) => ({
                    ...row,
                    dispositionLabel: this.dispositionLabel(row.disposition),
                    reasonLabel: this.reasonLabel(row.reasonCode)
                }));
                this.isEmpty = this.displayLines.length === 0;
            })
            .catch(() => {
                if (requestOrderSummaryId === this.orderSummaryId) {
                    this.displayLines = [];
                    this.errorMessage = readError;
                }
            });

        const approvalRequest = getReturnApprovalStatuses({ orderSummaryId: requestOrderSummaryId })
            .then((rows) => {
                if (requestOrderSummaryId !== this.orderSummaryId) {
                    return;
                }
                this.displayApprovals = (rows || [])
                    .filter((row) => row.Return_Approval_Status__c)
                    .map((row) => ({
                        returnOrderId: row.Id,
                        returnOrderNumber: row.ReturnOrderNumber,
                        statusLabel: this.approvalStatusLabel(row.Return_Approval_Status__c)
                    }));
            })
            .catch(() => {
                if (requestOrderSummaryId === this.orderSummaryId) {
                    this.displayApprovals = [];
                    this.approvalStatusError = approvalStatusReadError;
                }
            });

        Promise.all([eligibilityRequest, approvalRequest]).finally(() => {
            if (requestOrderSummaryId === this.orderSummaryId) {
                this.isLoading = false;
            }
        });
    }

    dispositionLabel(disposition) {
        switch (disposition) {
            case 'ELIGIBLE': return eligible;
            case 'NOT_RETURNABLE': return notReturnable;
            case 'WARRANTY': return warranty;
            case 'OUTSIDE_WINDOW': return outsideWindow;
            default: return review;
        }
    }

    approvalStatusLabel(statusValue) {
        switch (statusValue) {
            case 'Pending': return approvalPending;
            case 'Approved': return approvalApproved;
            case 'Rejected': return approvalRejected;
            default: return '';
        }
    }

    reasonLabel(reasonCode) {
        switch (reasonCode) {
            case 'WITHIN_RETURN_WINDOW': return eligibleReason;
            case 'POLICY_NOT_RETURNABLE': return notReturnableReason;
            case 'WARRANTY_CONDITION_MET':
            case 'POLICY_WARRANTY_ROUTE': return warrantyReason;
            case 'RETURN_WINDOW_EXPIRED': return expiredReason;
            default: return reviewReason;
        }
    }
}