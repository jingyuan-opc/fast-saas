#!/bin/bash

# 基于docker容器的依赖服务（MySQL、Redis、Nginx）部署脚本
# 版本: 1.0
# 功能: 自动化部署Fast SaaS项目的依赖服务（MySQL、Redis、Nginx）到Docker环境
# 注意: 请确保已安装Docker和docker-compose，且使用root用户执行此脚本
# 执行此脚本前请确认在项目根目录中创建了.env文件，并配置了正确的数据库信息等各种应用运行的配置
# 如果需要修改MySQL用户密码，需在docker-compose.yml中修改MYSQL_ROOT_PASSWORD并将新密码修改到此脚本中创建数据库命令处：# 创建数据库
# mysql -u root -p"root@2025fastsaas" -e "CREATE DATABASE IF NOT EXISTS fast_saas CHARACTER SET utf8mb4;"



echo "========================================"
echo "Fast SaaS 基于docker容器的一键依赖服务（MySQL、Redis、Nginx）部署脚本"
echo "========================================"

# 检查是否以root用户执行
if [ "$EUID" -ne 0 ]; then
  echo "错误: 请以root用户权限执行此脚本！"
  exit 1
fi

# 1. 使用docker-compose创建mysql、redis、nginx容器
echo "\n步骤1: 启动Docker容器..."
docker-compose up -d
if [ $? -eq 0 ]; then
  echo "容器启动成功"
else
  echo "错误: 容器启动失败！"
  exit 1
fi

# 检查容器状态
echo "\n容器状态检查:"
docker-compose ps


# 2. 创建MySQL socket软链接并等待MySQL启动
 echo "\n步骤2: 创建MySQL socket软链接并等待MySQL启动..."

# 等待MySQL socket文件出现
 max_attempts=10
 attempt=1
 while [ $attempt -le $max_attempts ]; do
   if [ -S /var/lib/mysql/mysqld.sock ]; then
     echo "MySQL socket文件已找到"
     break
   fi
   echo "等待MySQL启动... ($attempt/$max_attempts)"
   sleep 2
   attempt=$((attempt + 1))
 done

 if [ $attempt -gt $max_attempts ]; then
   echo "错误: MySQL服务启动超时，socket文件未找到！"
   exit 1
 fi

# 创建软链接
 ln -sf /var/lib/mysql/mysqld.sock /var/lib/mysql/mysql.sock
 if [ $? -eq 0 ]; then
   echo "mysql.sock软链接创建成功"
 else
   echo "错误: mysql.sock软链接创建失败！"
   exit 1
 fi

# 3. 创建数据库
 echo "\n等待数据库服务启动成功..."
sleep 30

 echo "\n步骤3: 创建数据库 fast_saas..."
# 创建数据库
 mysql -u root -p"root@2025fastsaas" -e "CREATE DATABASE IF NOT EXISTS fast_saas CHARACTER SET utf8mb4;"
if [ $? -eq 0 ]; then
  echo "数据库创建成功或已存在"
else
  echo "错误: 数据库创建失败！请检查MySQL服务是否运行正常。且MySQL root密码【a2y26CHa34yjBrKd(l7)】是否正确。"
  exit 1
fi


# 完成提示
echo "\n========================================"
echo "🎉 部署完成！"
echo "========================================"
echo "项目已成功部署到Docker环境。"
echo "访问地址: http://您的服务器IP"

echo "如果需要停止服务，可以执行: docker stop fast-saas"