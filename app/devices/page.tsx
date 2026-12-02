import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { DeviceCard, FeaturePageShell } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { devicesData } from "@/data/devices";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.devices),
  description = i18n(I18nKey.devicesSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/devices/" } };

export default function DevicesPage() {
  if (!siteConfig.featurePages.devices) notFound();
  const brands = Object.keys(devicesData);
  const items = brands.flatMap((brand) => devicesData[brand].map((device) => ({ brand, device })));
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.friendsFilterAll),
      icon: "material-symbols:apps",
      count: items.length,
    },
    ...brands.map((brand) => ({
      value: brand,
      label: brand,
      count: devicesData[brand].length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={items.map((item) => [item.brand])}
          className="feature-grid devices"
          emptyText="No devices"
        >
          {items.map(({ brand, device }, index) => (
            <DeviceCard device={device} index={index} key={`${brand}-${device.name}`} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
