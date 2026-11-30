import { Link } from '@inertiajs/react';
import { StoreLayout, useStore } from '../../components/store/StoreLayout';

import { PageHeader } from '@/components/store/system';

export default function Info({
    section,
    canonical,
}: {
    section: string;
    canonical: string;
}) {
    const { t, support, staging } = useStore();
    const title = (
        {
            about: t('About BirrCart', 'ስለ ብር ካርት'),
            contact: t('Contact us', 'ያግኙን'),
            support: t('Store support', 'የሱቅ ድጋፍ'),
            privacy: t('Privacy', 'ግላዊነት'),
        } as Record<string, string>
    )[section];
    return (
        <StoreLayout title={title} canonical={canonical}>
            <div className="bc-wrap bc-page">
                <div className="bc-info bc-reading-page">
                    <PageHeader title={title} />
                    {section === 'about' && (
                        <>
                            <p>
                                {t(
                                    'BirrCart is one independent store in Addis Ababa. Our catalog brings physical goods, downloadable files and professional services into one checkout in Ethiopian birr.',
                                    'ብር ካርት በአዲስ አበባ የሚገኝ ገለልተኛ ሱቅ ነው። ዕቃዎችን፣ ዲጂታል ፋይሎችንና ሙያዊ አገልግሎቶችን በአንድ ትዕዛዝ በብር መግዛት ይችላሉ።',
                                )}
                            </p>
                            <Link href="/shop" className="bc-button">
                                {t('Explore the shop', 'ሱቁን ይጎብኙ')}
                            </Link>
                        </>
                    )}
                    {section === 'privacy' && (
                        <>
                            <h2>
                                {t(
                                    'Information used for orders',
                                    'ለትዕዛዝ የሚውል መረጃ',
                                )}
                            </h2>
                            <p>
                                {t(
                                    'The store uses your name and email to identify your order and provide access to purchased files. Physical deliveries also require a phone number and address. A service order includes the brief you submit.',
                                    'ሱቁ ትዕዛዝዎን ለመለየትና የገዙትን ፋይል ለማቅረብ ስምና ኢሜይልዎን ይጠቀማል። ማድረስ ሲያስፈልግ ስልክና አድራሻ ያስፈልጋሉ። የአገልግሎት ትዕዛዝ የሰጡትን መግለጫ ይይዛል።',
                                )}
                            </p>
                            <h2>
                                {t(
                                    'Access to delivery details',
                                    'የማድረሻ መረጃ መዳረሻ',
                                )}
                            </h2>
                            <p>
                                {t(
                                    'The owner and the staff member assigned to your delivery use the contact details needed to deliver your order. Affiliates see commission and order information without buyer contact details.',
                                    'ባለቤቱና ለትዕዛዝዎ የተመደበው ሠራተኛ ለማድረስ የሚያስፈልገውን መረጃ ይጠቀማሉ። አጋሮች የገዢውን የመገናኛ መረጃ ሳያዩ የኮሚሽንና የትዕዛዝ መረጃ ያያሉ።',
                                )}
                            </p>
                            <h2>
                                {t(
                                    'Access and deletion requests',
                                    'የመረጃ ማግኘትና ማስወገድ ጥያቄ',
                                )}
                            </h2>
                            <p>
                                {t(
                                    'Contact store support about access, correction, deletion or retention of your information. Include your order reference if relevant.',
                                    'መረጃዎን ለማግኘት፣ ለማረም፣ ለማስወገድ ወይም ስለ ማቆያ ጊዜ ለማወቅ የሱቅ ድጋፍን ያግኙ። ካስፈለገ የትዕዛዝ መለያዎን ያካትቱ።',
                                )}
                            </p>
                            <Link className="bc-text-link" href="/contact">
                                {t('Contact the store', 'ሱቁን ያግኙ')}
                            </Link>
                        </>
                    )}
                    {section === 'support' && (
                        <>
                            <h2>{t('Where is my order?', 'ትዕዛዜ የት ነው?')}</h2>
                            <p>
                                {t(
                                    'Open your order receipt to check payment, delivery and service progress. Signed-in customers can also open their orders from their account.',
                                    'ክፍያ፣ ማድረስና አገልግሎት ያሉበትን ደረጃ ለማየት የትዕዛዝ ደረሰኝዎን ይክፈቱ። ወደ መለያ የገቡ ደንበኞች ትዕዛዞችን ከመለያቸው ማየት ይችላሉ።',
                                )}
                            </p>
                            <Link href="/account" className="bc-text-link">
                                {t('My orders', 'የእኔ ትዕዛዞች')}
                            </Link>
                            <h2>
                                {t('How do downloads work?', 'ፋይል እንዴት ይወርዳል?')}
                            </h2>
                            <p>
                                {t(
                                    'Once payment is verified, open the file link on your order receipt. If a link expires, refresh the receipt to get a fresh download link.',
                                    'ክፍያ ከተረጋገጠ በኋላ በትዕዛዝ ደረሰኝ ላይ ያለውን የፋይል አገናኝ ይክፈቱ። ጊዜው ካለፈ ገጹን በማደስ አዲስ አገናኝ ያግኙ።',
                                )}
                            </p>
                            <Link href="/contact" className="bc-text-link">
                                {t('Contact support', 'ድጋፍ ያግኙ')}
                            </Link>
                        </>
                    )}
                    {section === 'contact' && (
                        <>
                            <p>
                                {t(
                                    'For an order question, include your order reference. For a service inquiry, describe the work, deliverables and preferred timing.',
                                    'ስለ ትዕዛዝ ሲጠይቁ የትዕዛዝ መለያዎን ያካትቱ። ስለ አገልግሎት ሲጠይቁ ሥራውን፣ የሚፈልጉትን ውጤትና የጊዜ ገደብ ይግለጹ።',
                                )}
                            </p>
                            <div className="bc-actions">
                                {support.whatsapp && (
                                    <a
                                        className="bc-button"
                                        href={support.whatsapp}
                                    >
                                        WhatsApp
                                    </a>
                                )}
                                {support.telegram && (
                                    <a
                                        className="bc-button bc-secondary"
                                        href={support.telegram}
                                    >
                                        Telegram
                                    </a>
                                )}
                            </div>
                            {!support.whatsapp && !support.telegram && (
                                <p className="bc-notice">
                                    {staging
                                        ? t(
                                              'Support contacts await owner configuration in this demo.',
                                              'በዚህ የሙከራ ሱቅ የድጋፍ አድራሻዎች በባለቤቱ ይዋቀራሉ።',
                                          )
                                        : t(
                                              'Store contact channels are currently unavailable.',
                                              'የሱቅ መገናኛ አድራሻዎች ለጊዜው አይገኙም።',
                                          )}
                                </p>
                            )}
                            <Link className="bc-text-link" href="/support">
                                {t(
                                    'Order and download help',
                                    'የትዕዛዝና ማውረጃ እርዳታ',
                                )}
                            </Link>
                        </>
                    )}
                </div>
            </div>
        </StoreLayout>
    );
}
