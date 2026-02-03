import geographyData from './thailand-geography.json';

export interface GeographyItem {
  id: number;
  provinceCode: number;
  provinceNameEn: string;
  provinceNameTh: string;
  districtCode: number;
  districtNameEn: string;
  districtNameTh: string;
  subdistrictCode: number;
  subdistrictNameEn: string;
  subdistrictNameTh: string;
  postalCode: number;
}

const data = geographyData as GeographyItem[];

export interface Province {
  code: number;
  nameTh: string;
  nameEn: string;
}

export interface District {
  code: number;
  nameTh: string;
  nameEn: string;
  provinceCode: number;
}

export interface SubDistrict {
  code: number;
  nameTh: string;
  nameEn: string;
  districtCode: number;
  provinceCode: number;
  postalCode: string;
}

// Get all unique provinces
export const getAllProvinces = (): Province[] => {
  const provinceMap = new Map<number, Province>();
  
  data.forEach(item => {
    if (!provinceMap.has(item.provinceCode)) {
      provinceMap.set(item.provinceCode, {
        code: item.provinceCode,
        nameTh: item.provinceNameTh,
        nameEn: item.provinceNameEn,
      });
    }
  });
  
  return Array.from(provinceMap.values()).sort((a, b) => 
    a.nameTh.localeCompare(b.nameTh, 'th')
  );
};

// Get districts by province
export const getDistrictsByProvince = (provinceName: string): District[] => {
  const districtMap = new Map<number, District>();
  
  data
    .filter(item => item.provinceNameTh === provinceName)
    .forEach(item => {
      if (!districtMap.has(item.districtCode)) {
        districtMap.set(item.districtCode, {
          code: item.districtCode,
          nameTh: item.districtNameTh,
          nameEn: item.districtNameEn,
          provinceCode: item.provinceCode,
        });
      }
    });
  
  return Array.from(districtMap.values()).sort((a, b) => 
    a.nameTh.localeCompare(b.nameTh, 'th')
  );
};

// Get subdistricts by district
export const getSubDistrictsByDistrict = (districtName: string, provinceName: string): SubDistrict[] => {
  const subDistrictMap = new Map<number, SubDistrict>();
  
  data
    .filter(item => 
      item.districtNameTh === districtName && 
      item.provinceNameTh === provinceName
    )
    .forEach(item => {
      if (!subDistrictMap.has(item.subdistrictCode)) {
        subDistrictMap.set(item.subdistrictCode, {
          code: item.subdistrictCode,
          nameTh: item.subdistrictNameTh,
          nameEn: item.subdistrictNameEn,
          districtCode: item.districtCode,
          provinceCode: item.provinceCode,
          postalCode: item.postalCode.toString(),
        });
      }
    });
  
  return Array.from(subDistrictMap.values()).sort((a, b) => 
    a.nameTh.localeCompare(b.nameTh, 'th')
  );
};

// Get postal code by subdistrict
export const getPostalCode = (subdistrictName: string, districtName: string, provinceName: string): string => {
  const item = data.find(item => 
    item.subdistrictNameTh === subdistrictName &&
    item.districtNameTh === districtName &&
    item.provinceNameTh === provinceName
  );
  
  return item ? item.postalCode.toString() : '';
};
