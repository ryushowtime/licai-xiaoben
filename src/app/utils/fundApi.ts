export interface FundSearchResult {
  code: string;
  pinyin: string;
  name: string;
  type: string;
  pinyinFull: string;
}

export interface RealtimeNavData {
  fundcode: string;
  name: string;
  jzrq: string; // date
  dwjz: string; // unit nav
  gsz: string; // estimated nav
  gszzl: string; // estimated change rate
  gztime: string; // time
}

export interface HistoryNavData {
  Data: {
    LSJZList: {
      FSRQ: string; // date
      DWJZ: string; // unit nav
      LJJZ: string; // cumulative nav
      JZZZL: string; // daily change rate
    }[];
  };
}

const jsonp = <T>(url: string, callbackName: string): Promise<T> => {
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    const cleanup = () => {
      delete (window as any)[callbackName];
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
    
    (window as any)[callbackName] = (data: T) => {
      resolve(data);
      cleanup();
    };
    
    script.onerror = () => {
      reject(new Error(`JSONP request to ${url} failed`));
      cleanup();
    };
    
    script.src = url;
    document.head.appendChild(script);
    
    // Add a 10s timeout
    setTimeout(() => {
      reject(new Error(`JSONP request to ${url} timed out`));
      cleanup();
    }, 10000);
  });
};

export const fetchAllFunds = async (): Promise<FundSearchResult[]> => {
  try {
    // The fundcode_search.js defines `var r = [...]`
    // We can load it and read `window.r`
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://fund.eastmoney.com/js/fundcode_search.js';
      script.onload = () => {
        const rawList = (window as any).r;
        if (Array.isArray(rawList)) {
          const results = rawList.map((item: any[]) => ({
            code: item[0],
            pinyin: item[1],
            name: item[2],
            type: item[3],
            pinyinFull: item[4]
          }));
          resolve(results);
        } else {
          resolve([]);
        }
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      script.onerror = () => {
        reject(new Error('Failed to load fund search list'));
        if (script.parentNode) script.parentNode.removeChild(script);
      };
      document.head.appendChild(script);
      setTimeout(() => reject(new Error('Timeout loading fund search list')), 10000);
    });
  } catch (error) {
    console.error('Failed to fetch all funds:', error);
    return [];
  }
};

export const fetchRealtimeNav = async (fundCode: string): Promise<RealtimeNavData | null> => {
  try {
    const url = `https://fundgz.1234567.com.cn/js/${fundCode}.js`;
    // The API uses `jsonpgz({...})` so we need to define jsonpgz in window
    return await jsonp<RealtimeNavData>(url, 'jsonpgz');
  } catch (error) {
    console.error(`Failed to fetch realtime NAV for ${fundCode}:`, error);
    return null;
  }
};

export const fetchHistoryNav = async (fundCode: string, page = 1, pageSize = 30): Promise<HistoryNavData | null> => {
  try {
    // The API might support callback for JSONP. Let's pass callback=jsonpHistoryCallback
    const callbackName = `jsonpHistoryCallback_${fundCode}_${Date.now()}`;
    const url = `https://api.fund.eastmoney.com/f10/lsjz?fundCode=${fundCode}&pageIndex=${page}&pageSize=${pageSize}&callback=${callbackName}`;
    
    // Some EastMoney APIs require a referer when accessed directly, but jsonp in a browser might still work if they don't block empty referer.
    // If it fails, we return null.
    return await jsonp<HistoryNavData>(url, callbackName);
  } catch (error) {
    console.error(`Failed to fetch history NAV for ${fundCode}:`, error);
    return null;
  }
};
