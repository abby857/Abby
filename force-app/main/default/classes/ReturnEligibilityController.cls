public with sharing class ReturnEligibilityController {
    @AuraEnabled(cacheable=true)
    public static List<ReturnEligibilityLineView> getOrderLineEligibility(Id orderSummaryId) {
        if (orderSummaryId == null || orderSummaryId.getSObjectType() != OrderSummary.SObjectType) {
            throw new AuraHandledException(System.Label.Return_Eligibility_Invalid_Order);
        }

        try {
            List<OrderItemSummary> orderLines = [
                SELECT Id, ProductCode, Quantity, Ship_Date__c, Category_Code__c,
                       OrderSummary.OriginalOrder.Type
                FROM OrderItemSummary
                WHERE OrderSummaryId = :orderSummaryId
                WITH USER_MODE
                ORDER BY LineNumber
            ];
            return evaluateLines(orderLines);
        } catch (Exception exceptionValue) {
            throw new AuraHandledException(System.Label.Return_Eligibility_Read_Error);
        }
    }

    @TestVisible
    private static List<ReturnEligibilityLineView> evaluateLines(List<OrderItemSummary> orderLines) {
        List<ReturnEligibilityInput> inputs = new List<ReturnEligibilityInput>();
        if (orderLines == null) {
            return new List<ReturnEligibilityLineView>();
        }

        for (OrderItemSummary line : orderLines) {
            ReturnEligibilityInput input = new ReturnEligibilityInput();
            if (line != null) {
                input.categoryCode = line.Category_Code__c;
                input.orderType = line.OrderSummary == null || line.OrderSummary.OriginalOrder == null
                    ? null
                    : line.OrderSummary.OriginalOrder.Type;
                input.shipDate = line.Ship_Date__c;
            }
            // No authoritative opened/used condition field is available in this org yet.
            input.warrantyConditionMet = null;
            inputs.add(input);
        }

        List<ReturnEligibilityResult> results = ReturnEligibilityService.evaluate(inputs);
        List<ReturnEligibilityLineView> views = new List<ReturnEligibilityLineView>();
        for (Integer indexValue = 0; indexValue < orderLines.size(); indexValue++) {
            OrderItemSummary line = orderLines[indexValue];
            ReturnEligibilityResult resultValue = results[indexValue];
            ReturnEligibilityLineView viewValue = new ReturnEligibilityLineView();
            if (line != null) {
                viewValue.lineId = line.Id;
                viewValue.productCode = line.ProductCode;
                viewValue.quantity = line.Quantity;
                viewValue.shipDate = line.Ship_Date__c;
            }
            viewValue.disposition = resultValue.disposition;
            viewValue.reasonCode = resultValue.reasonCode;
            viewValue.returnWindowDays = resultValue.returnWindowDays;
            views.add(viewValue);
        }
        return views;
    }

    @AuraEnabled(cacheable=true)
    public static List<ReturnOrder> getReturnApprovalStatuses(Id orderSummaryId) {
        if (orderSummaryId == null || orderSummaryId.getSObjectType() != OrderSummary.SObjectType) {
            return new List<ReturnOrder>();
        }

        try {
            return [
                SELECT Id, ReturnOrderNumber, Return_Approval_Status__c
                FROM ReturnOrder
                WHERE OrderSummaryId = :orderSummaryId
                WITH USER_MODE
                ORDER BY CreatedDate DESC
            ];
        } catch (Exception exceptionValue) {
            throw new AuraHandledException(System.Label.Return_Approval_Status_Read_Error);
        }
    }
}