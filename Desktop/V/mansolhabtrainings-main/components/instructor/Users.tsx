"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
// import UserCard from "./UserCard";
import { Card } from "../ui/card"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button" // Import Button

interface SerializedUser {
  id: string
  firstName: string | null
  lastName: string | null
  imageUrl: string | null
  emailAddress: string | null
  role: string
  createdAt: number
}

interface UsersProps {
  initialUsers: SerializedUser[]
}

interface RoleStyle {
  bg: string
  text: string
}

const getRoleStyle = (role: string): RoleStyle => {
  switch (role.toLowerCase()) {
    case "instructor":
      return { bg: "bg-purple-100", text: "text-purple-800" }
    case "teacher":
      return { bg: "bg-blue-100", text: "text-blue-800" }
    case "student":
      return { bg: "bg-green-100", text: "text-green-800" }
    default:
      return { bg: "bg-gray-100", text: "text-gray-800" }
  }
}

export default function Users({ initialUsers }: UsersProps) {
  const [users, setUsers] = useState(initialUsers)
  const [searchTerm, setSearchTerm] = useState("")
  const [filterRole, setFilterRole] = useState("all")
  const router = useRouter()

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.emailAddress?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      false ||
      user.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      false ||
      user.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      false

    if (filterRole === "all") return matchesSearch
    return matchesSearch && user.role.toLowerCase() === filterRole
  })

  const handleDownload = () => {
    if (filteredUsers.length === 0) {
      alert("No users to download.")
      return
    }

    // Define CSV headers
    const headers = ["ID", "First Name", "Last Name", "Email", "Role", "Joined Date"]

    // Map user data to CSV rows
    const rows = filteredUsers.map((user) => [
      user.id,
      user.firstName || "",
      user.lastName || "",
      user.emailAddress || "",
      user.role,
      new Date(user.createdAt).toLocaleDateString(),
    ])

    // Combine headers and rows, escaping commas and newlines in data
    const csvContent = [
      headers
        .map((header) => `"${header.replace(/"/g, '""')}"`)
        .join(","), // Quote headers
      ...rows.map(
        (row) => row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(","), // Quote and escape fields
      ),
    ].join("\n")

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob)
      link.setAttribute("href", url)
      link.setAttribute("download", "users_data.csv")
      link.style.visibility = "hidden"
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
    }
  }

  return (
    <div className="p-2 xs:p-3 sm:p-4 md:p-6 space-y-3 xs:space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 xs:gap-4 bg-white p-3 xs:p-4 rounded-lg shadow-sm">
        <h1 className="text-lg xs:text-xl sm:text-2xl font-bold text-gray-800 text-center sm:text-left">
          User Management
        </h1>
        <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4">
          <Input
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-sm xs:text-base"
          />
          <div className="flex flex-col gap-2 xs:gap-3 sm:flex-row sm:gap-4">
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-full sm:w-40 text-sm xs:text-base">
                <SelectValue placeholder="Filter by role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="student">Students</SelectItem>
                <SelectItem value="teacher">Teachers</SelectItem>
                <SelectItem value="instructor">Instructors</SelectItem>
              </SelectContent>
            </Select>
            <Button onClick={handleDownload} className="w-full sm:w-auto text-sm xs:text-base py-2 xs:py-2.5">
              Download Users
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 xs:gap-4 sm:gap-6">
        {filteredUsers.map((user) => {
          const roleStyle = getRoleStyle(user.role)
          return (
            <Card key={user.id} className="p-3 xs:p-4 sm:p-6 hover:shadow-lg transition-shadow">
              <div className="flex flex-col items-center space-y-3 xs:space-y-4 sm:flex-row sm:items-start sm:space-y-0 sm:space-x-4">
                <Avatar className="h-12 w-12 xs:h-14 xs:w-14 sm:h-16 sm:w-16 border-2 border-blue-500 flex-shrink-0">
                  <AvatarImage src={user.imageUrl || undefined} alt={user.firstName || "User"} />
                  <AvatarFallback className="text-xs xs:text-sm">{user.firstName?.[0] || "U"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 text-center sm:text-left w-full min-w-0">
                  <h3 className="text-base xs:text-lg font-semibold text-gray-900 break-words leading-tight">
                    {user.firstName || ""} {user.lastName || ""}
                  </h3>
                  <p className="text-xs xs:text-sm text-gray-500 break-all mt-1">{user.emailAddress}</p>
                  <div className="mt-2 xs:mt-3 flex flex-wrap gap-1 xs:gap-2 justify-center sm:justify-start">
                    <span className={`px-2 py-1 ${roleStyle.bg} ${roleStyle.text} text-xs rounded-full`}>
                      {user.role}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Active</span>
                  </div>
                  <div className="mt-2 xs:mt-3 sm:mt-4 text-xs text-gray-500">
                    Joined: {new Date(user.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </Card>
          )
        })}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-6 xs:py-8 sm:py-10">
          <p className="text-gray-500 text-xs xs:text-sm sm:text-base px-4">
            No users found matching your search criteria.
          </p>
        </div>
      )}
    </div>
  )
}
