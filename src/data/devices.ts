// 设备数据配置文件

export interface Device {
  name: string;
  image: string;
  specs: string;
  description: string;
  link: string;
}

// 设备类别类型，支持品牌和自定义类别
export type DeviceCategory = Record<string, Device[]> & {
  自定义?: Device[];
};

export const devicesData: DeviceCategory = {
  OnePlus: [
    {
      name: "OnePlus 13",
      image: "/images/device/oneplus13.png",
      specs: "黑曜秘境 / 12G + 256GB",
      description: "旗舰性能，哈苏影像，100W 超级闪充。",
      link: "https://www.oneplus.com/cn/13",
    },
  ],
  电脑: [
    {
      name: "RGO 枪神10X (2026) GM 1000",
      image: "/images/device/gm-1000.png",
      specs: "Ryzen 9 9950X3D2 / GeForce RTX 5080 / 32GB + 4TB",
      description: "专为 Windows 11 高负载游戏与专业创作而生",
      link: "https://rog.asus.com.cn/desktops/full-tower/rog-g1000-2026-gm1000/",
    },
  ],
};
