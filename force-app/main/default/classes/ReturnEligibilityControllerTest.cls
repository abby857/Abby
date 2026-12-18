@IsTest
private with sharing class ReturnEligibilityControllerTest {
    @IsTest
    static void rejectsMissingOrderSummaryId() {
        Boolean exceptionThrown = false;
        try {
            ReturnEligibilityController.getOrderLineEligibility(null);
        } catch (AuraHandledException expectedException) {
            exceptionThrown = true;
        }
        System.assertEquals(true, exceptionThrown, 'A missing Order Summary ID must not return order-line data.');
    }

    @IsTest
    static void queryFailuresAreReturnedAsHandledErrors() {
        Id unknownOrderSummaryId = Id.valueOf(
            OrderSummary.SObjectType.getDescribe().getKeyPrefix() + '000000000000'
        );
        Boolean exceptionThrown = false;
        try {
            ReturnEligibilityController.getOrderLineEligibility(unknownOrderSummaryId);
        } catch (AuraHandledException expectedException) {
            exceptionThrown = true;
        }
        System.assertEquals(true, exceptionThrown, 'A failed user-mode query must not leak raw query details.');
    }

    @IsTest
    static void mapsOrderLineAndReturnsReviewWhenOrderTypeIsUnknown() {
        OrderItemSummary line = new OrderItemSummary(
            Ship_Date__c = Date.today(),
            Category_Code__c = 'FST'
        );
        List<ReturnEligibilityLineView> results = ReturnEligibilityController.evaluateLines(
            new List<OrderItemSummary>{line}
        );

        System.assertEquals(1, results.size());
        System.assertEquals(null, results[0].productCode);
        System.assertEquals(null, results[0].quantity);
        System.assertEquals(Date.today(), results[0].shipDate);
        System.assertEquals('REVIEW_REQUIRED', results[0].disposition);
        System.assertEquals('CATEGORY_OR_ORDER_TYPE_MISSING', results[0].reasonCode);
    }

    @IsTest
    static void returnsNoApprovalStatusesWhenOrderSummaryIdIsMissing() {
        System.assertEquals(
            0,
            ReturnEligibilityController.getReturnApprovalStatuses(null).size(),
            'A missing Order Summary ID must not return approval status data.'
        );
    }
}