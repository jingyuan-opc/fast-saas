/**
 * 设备检测工具类
 * 用于检测用户代理字符串是否是移动端或平板设备
 */
export class DeviceDetector {
  private userAgent: string

  constructor(userAgent: string) {
    this.userAgent = userAgent.toLowerCase()
  }

  /**
   * 检测是否是移动设备
   * @returns boolean
   */
  isMobile(): boolean {
    const mobileKeywords = [
      'android', 'iphone', 'ipod', 'blackberry', 
      'windows phone', 'mobile', 'opera mini','weixin'
    ]
    
    return mobileKeywords.some(keyword => this.userAgent.includes(keyword))
  }

  /**
   * 检测是否是平板设备
   * @returns boolean
   */
  isTablet(): boolean {
    const tabletKeywords = [
      'ipad', 'tablet', 'kindle', 'silk', 
      'playbook', 'nexus', 'android(?!.*mobile)'
    ]
    
    // 特殊处理iPad，因为新版本的iPad UA可能不包含"iPad"
    if (this.userAgent.includes('macintosh') && this.userAgent.includes('touch')) {
      return true
    }
    
    return tabletKeywords.some(keyword => {
      if (keyword === 'android(?!.*mobile)') {
        // 使用正则表达式匹配Android但不包含mobile的情况
        const regex = /android(?!.*mobile)/
        return regex.test(this.userAgent)
      }
      return this.userAgent.includes(keyword)
    })
  }

  /**
   * 检测是否是移动设备或平板设备
   * @returns boolean
   */
  isMobileOrTablet(): boolean {
    return this.isMobile() || this.isTablet()
  }

  /**
   * 检测是否是桌面设备
   * @returns boolean
   */
  isDesktop(): boolean {
    return !this.isMobileOrTablet()
  }

  /**
   * 获取设备类型
   * @returns 'mobile' | 'tablet' | 'desktop'
   */
  getDeviceType(): 'mobile' | 'tablet' | 'desktop' {
    if (this.isTablet()) return 'tablet'
    if (this.isMobile()) return 'mobile'
    return 'desktop'
  }

  /**
   * 检测是否是iOS设备
   * @returns boolean
   */
  isIOS(): boolean {
    return /iphone|ipad|ipod/.test(this.userAgent)
  }

  /**
   * 检测是否是Android设备
   * @returns boolean
   */
  isAndroid(): boolean {
    return this.userAgent.includes('android')
  }
}

/**
 * 便捷函数：检测用户代理是否是移动设备或平板设备
 * @param userAgent 用户代理字符串
 * @returns boolean
 */
export function isMobileOrTablet(userAgent: string): boolean {
  const detector = new DeviceDetector(userAgent)
  return detector.isMobileOrTablet()
}

/**
 * 便捷函数：获取设备类型
 * @param userAgent 用户代理字符串
 * @returns 'mobile' | 'tablet' | 'desktop'
 */
export function getDeviceType(userAgent: string): 'mobile' | 'tablet' | 'desktop' {
  const detector = new DeviceDetector(userAgent)
  return detector.getDeviceType()
}