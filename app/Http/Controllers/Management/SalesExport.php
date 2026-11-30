<?php

namespace App\Http\Controllers\Management;

use App\Growth\Reports;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class SalesExport
{
    public function __invoke(Reports $reports): StreamedResponse
    {
        $report = $reports->snapshot();

        return response()->streamDownload(function () use ($report): void {
            $out = fopen('php://output', 'w');
            if ($out === false) {
                throw new \RuntimeException('Unable to write the sales export.');
            }
            fputcsv($out, ['Section', 'Metric or label', 'Count', 'Amount (ETB santim)'], escape: '');
            foreach (['Total orders' => 'orders', 'Completed orders' => 'completed', 'Service work orders' => 'services'] as $label => $field) {
                fputcsv($out, ['Summary', $label, $report[$field], ''], escape: '');
            }
            foreach (['Gross merchandise after discounts' => 'grossMinor', 'Merchandise refunds' => 'refundMinor',
                'Delivery fees collected' => 'deliveryMinor', 'Delivery fees refunded' => 'refundedDeliveryMinor'] as $label => $field) {
                fputcsv($out, ['Summary', $label, '', $report[$field]], escape: '');
            }
            foreach ($report['groups'] as $section => $rows) {
                foreach ($rows as $row) {
                    $label = (string) $row->label;
                    if (preg_match('/^(?:[\x00-\x20]*[=+@-]|[\t\r\n])/', $label)) {
                        $label = "'".$label;
                    }
                    fputcsv($out, [$section, $label, $row->quantity, $row->minor], escape: '');
                }
            }
            fclose($out);
        }, 'birrcart-sales-'.now('Africa/Addis_Ababa')->format('Y-m-d').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
