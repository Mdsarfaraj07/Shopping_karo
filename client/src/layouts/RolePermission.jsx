import { useSelector } from "react-redux"

const RolePermission = ({ roles,children })=>{
  const role = useSelector(state => state.user.role)

  if(!roles.includes(role)){
    return <p className="m-4 rounded bg-red-100 p-4 text-red-700">You do not have permission to view this page.</p>
  }

  return children
}

export default RolePermission
