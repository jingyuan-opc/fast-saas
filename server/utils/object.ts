/**
 * 对象复制工具方法
 * 用于将源对象的字段复制到目标对象中
 * 只复制目标对象中存在的字段，不复制不存在的字段
 */

/**
 * 复制源对象的字段到目标对象中
 * @param target 目标对象（类实例）
 * @param source 源对象
 * @returns 目标对象
 */
export function assignFields<T extends object>(target: T, source: Record<string, unknown>): T {
  if (!source || typeof source !== 'object') {
    return target
  }

  // 获取目标对象的所有自有属性名
  const targetKeys = Object.getOwnPropertyNames(target)

  targetKeys.forEach(key => {
    if (source[key] !== undefined) {
      (target as Record<string, unknown>)[key] = source[key]
    }
  })

  return target
}

/**
 * 复制源对象的字段到一个新实例中
 * @param TargetClass 目标类
 * @param source 源对象
 * @returns 目标类的实例
 */
export function createFrom<T>(
  TargetClass: new (...args: any[]) => T,
  source: Record<string, unknown>
): T {
  if (!source || typeof source !== 'object') {
    return new TargetClass()
  }

  const instance = new TargetClass()
  // 类型断言，确保 instance 是 object 类型
  return assignFields(instance as object, source) as T
}

/**
 * 批量复制数组中的对象
 * @param TargetClass 目标类
 * @param sources 源对象数组
 * @returns 目标类实例数组
 */
export function createArrayFrom<T>(
  TargetClass: new (...args: any[]) => T,
  sources: Record<string, unknown>[]
): T[] {
  if (!Array.isArray(sources)) {
    return []
  }

  return sources.map(source => createFrom(TargetClass, source))
}

/**
 * 深度复制对象（只复制目标类存在的字段）
 * @param TargetClass 目标类
 * @param source 源对象
 * @returns 目标类实例的深拷贝
 */
export function deepClone<T>(
  TargetClass: new (...args: any[]) => T,
  source: Record<string, unknown>
): T {
  if (!source || typeof source !== 'object') {
    return new TargetClass()
  }

  const instance = new TargetClass()

  // 获取目标类实例的所有自有属性名
  const targetKeys = Object.getOwnPropertyNames(instance)

  // 递归复制嵌套对象
  Object.keys(source).forEach(key => {
    if (targetKeys.includes(key)) {
      const sourceValue = source[key]

      // 如果是对象类型且目标属性也存在，则递归复制
      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue)
      ) {
        (instance as Record<string, unknown>)[key] = JSON.parse(JSON.stringify(sourceValue))
      } else {
        (instance as Record<string, unknown>)[key] = sourceValue
      }
    }
  })

  return instance
}

/**
 * 从对象中选择指定的字段
 * @param obj 源对象
 * @param keys 要选择的字段名数组
 * @returns 包含指定字段的新对象
 */
export function pick<T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> {
  const result = {} as Pick<T, K>

  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key]
    }
  })

  return result
}
